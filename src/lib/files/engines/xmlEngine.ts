/**
 * Safe browser-local XML validator, pretty-printer, and minifier.
 * Strictly blocks DOCTYPE and ENTITY declarations to prevent XXE and
 * entity-expansion attacks without resolving any external resources or DTDs.
 */

export interface XmlFormatResult {
  ok: true;
  output: string;
  rootTag: string;
  elementCount: number;
  byteLength: number;
}

export interface XmlFormatError {
  ok: false;
  error: string;
}

export type XmlOperationOutcome = XmlFormatResult | XmlFormatError;

function containsDisallowedDtdOrEntity(input: string): string | null {
  if (/<!\s*ENTITY\b/i.test(input)) {
    return 'XML contains a <!ENTITY> declaration. Entity declarations are blocked for safety to prevent XXE and expansion attacks.';
  }
  if (/<!\s*DOCTYPE\b/i.test(input)) {
    return 'XML contains a <!DOCTYPE> declaration. External DTD resolution is disabled and DOCTYPE blocks are rejected for safety.';
  }
  return null;
}

function escapeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlAttr(value: string): string {
  return escapeXmlText(value).replace(/"/g, '&quot;');
}

function serializeXmlNode(
  node: Node,
  indentUnit: string,
  depth: number,
  counter: { elements: number }
): string {
  const pad = indentUnit ? indentUnit.repeat(depth) : '';
  const nl = indentUnit ? '\n' : '';

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text.trim() ? escapeXmlText(text.trim()) : '';
  }

  if (node.nodeType === Node.CDATA_SECTION_NODE) {
    return `<![CDATA[${node.textContent ?? ''}]]>`;
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    return `${pad}<!--${node.textContent ?? ''}-->`;
  }

  if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
    const pi = node as ProcessingInstruction;
    return `${pad}<?${pi.target}${pi.data ? ` ${pi.data}` : ''}?>`;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  counter.elements += 1;
  const el = node as Element;
  const attrs = Array.from(el.attributes)
    .map((a) => ` ${a.name}="${escapeXmlAttr(a.value)}"`)
    .join('');

  const significantChildren = Array.from(el.childNodes).filter((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      return (child.textContent ?? '').trim().length > 0;
    }
    return true;
  });

  if (significantChildren.length === 0) {
    return `${pad}<${el.tagName}${attrs}/>`;
  }

  if (
    significantChildren.length === 1 &&
    significantChildren[0].nodeType === Node.TEXT_NODE
  ) {
    const text = escapeXmlText((significantChildren[0].textContent ?? '').trim());
    return `${pad}<${el.tagName}${attrs}>${text}</${el.tagName}>`;
  }

  const childrenStr = significantChildren
    .map((child) => serializeXmlNode(child, indentUnit, depth + 1, counter))
    .filter(Boolean)
    .join(nl);

  return `${pad}<${el.tagName}${attrs}>${nl}${childrenStr}${nl}${pad}</${el.tagName}>`;
}

/**
 * Fallback structural XML validator for non-DOM unit tests.
 */
function formatXmlWithoutDom(source: string, indentSize: number): XmlOperationOutcome {
  const tokens = source
    .replace(/>\s+</g, '><')
    .match(/(<\?[^?]*\?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[^>]+>|[^<]+)/g);
  if (!tokens) return { ok: false, error: 'Unable to tokenize XML input.' };

  const stack: string[] = [];
  const indentUnit = indentSize > 0 ? ' '.repeat(indentSize) : '';
  const lines: string[] = [];
  let elementCount = 0;
  let rootTag = '';

  for (const tok of tokens) {
    if (tok.startsWith('<?') || tok.startsWith('<!--') || tok.startsWith('<![CDATA[')) {
      lines.push(`${indentUnit.repeat(stack.length)}${tok}`);
    } else if (tok.startsWith('</')) {
      const name = tok.slice(2, -1).trim();
      const top = stack.pop();
      if (top !== name) {
        return {
          ok: false,
          error: `Mismatched closing tag </${name}> (expected </${top ?? 'none'}>).`,
        };
      }
      lines.push(`${indentUnit.repeat(stack.length)}${tok}`);
    } else if (tok.startsWith('<')) {
      const selfClosing = tok.endsWith('/>');
      const nameMatch = tok.match(/^<\s*([^\s/>]+)/);
      if (!nameMatch) return { ok: false, error: `Invalid XML tag syntax: ${tok}` };
      const name = nameMatch[1];
      if (!rootTag) rootTag = name;
      elementCount += 1;
      lines.push(`${indentUnit.repeat(stack.length)}${tok}`);
      if (!selfClosing) stack.push(name);
    } else {
      const trimmed = tok.trim();
      if (trimmed) {
        lines.push(`${indentUnit.repeat(stack.length)}${trimmed}`);
      }
    }
  }

  if (stack.length > 0) {
    return {
      ok: false,
      error: `Unclosed XML element <${stack[stack.length - 1]}>.`,
    };
  }
  if (!rootTag) {
    return { ok: false, error: 'XML document has no root element.' };
  }

  const output = indentSize > 0 ? lines.join('\n') : lines.join('');
  return {
    ok: true,
    output,
    rootTag,
    elementCount,
    byteLength: new TextEncoder().encode(output).byteLength,
  };
}

export function validateAndFormatXml(
  input: string,
  indentSize: 0 | 2 | 4 = 2
): XmlOperationOutcome {
  const trimmed = input.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste XML text or open an .xml file to validate.' };
  }

  const safetyIssue = containsDisallowedDtdOrEntity(trimmed);
  if (safetyIssue) {
    return { ok: false, error: safetyIssue };
  }

  if (typeof DOMParser === 'undefined') {
    return formatXmlWithoutDom(trimmed, indentSize);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'application/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    const rawMsg = (parserError.textContent ?? 'Invalid XML syntax.')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 260);
    return { ok: false, error: `XML parse error: ${rawMsg}` };
  }

  const counter = { elements: 0 };
  const indentUnit = indentSize > 0 ? ' '.repeat(indentSize) : '';
  const nl = indentSize > 0 ? '\n' : '';
  const declMatch = trimmed.match(/^(<\?xml\b[^?]*\?>)/i);
  const parts: string[] = [];
  if (declMatch) parts.push(declMatch[1]);

  for (const child of Array.from(doc.childNodes)) {
    const serialized = serializeXmlNode(child, indentUnit, 0, counter);
    if (serialized) parts.push(serialized);
  }

  const output = parts.join(nl);
  const rootTag = doc.documentElement?.tagName ?? '';

  return {
    ok: true,
    output,
    rootTag,
    elementCount: counter.elements,
    byteLength: new TextEncoder().encode(output).byteLength,
  };
}
