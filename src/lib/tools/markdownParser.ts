/**
 * Pure, safe Markdown AST parser for UVORA's Markdown Previewer.
 * Produces structured nodes rendered purely as React elements —
 * NEVER uses dangerouslySetInnerHTML and blocks unsafe URL protocols.
 */

export type MarkdownInlineNode =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'del'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export type MarkdownBlockNode =
  | { type: 'heading'; level: 1 | 2 | 3; children: MarkdownInlineNode[] }
  | { type: 'paragraph'; children: MarkdownInlineNode[] }
  | { type: 'blockquote'; children: MarkdownInlineNode[] }
  | {
      type: 'list';
      ordered: boolean;
      items: MarkdownInlineNode[][];
      taskStates?: (boolean | null)[];
    }
  | {
      type: 'table';
      headers: MarkdownInlineNode[][];
      rows: MarkdownInlineNode[][][];
    }
  | { type: 'codeblock'; language: string; code: string }
  | { type: 'hr' };

export function sanitizeMarkdownUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if ((trimmed.startsWith('/') && !trimmed.startsWith('//')) || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function parseInlineMarkdown(text: string): MarkdownInlineNode[] {
  const nodes: MarkdownInlineNode[] = [];
  const tokenRegex =
    /(`[^`]+`|~~[^~]+~~|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(text);

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push({ type: 'del', value: token.slice(2, -2) });
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push({ type: 'strong', value: token.slice(2, -2) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push({ type: 'em', value: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const safeHref = sanitizeMarkdownUrl(linkMatch[2]);
        if (safeHref) {
          nodes.push({ type: 'link', label: linkMatch[1], href: safeHref });
        } else {
          nodes.push({ type: 'text', value: linkMatch[1] });
        }
      } else {
        nodes.push({ type: 'text', value: token });
      }
    }

    lastIndex = match.index + token.length;
    match = tokenRegex.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length >= 2 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseMarkdownDocument(source: string): MarkdownBlockNode[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'codeblock', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        children: parseInlineMarkdown(headingMatch[2]),
      });
      i += 1;
      continue;
    }

    // GFM Pipe Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headerCells = splitTableRow(trimmed).map((cell) => parseInlineMarkdown(cell));
      i += 2; // Skip header + separator
      const rows: MarkdownInlineNode[][][] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        lines[i].trim().includes('|')
      ) {
        const rowCells = splitTableRow(lines[i]).map((cell) => parseInlineMarkdown(cell));
        while (rowCells.length < headerCells.length) {
          rowCells.push([{ type: 'text', value: '' }]);
        }
        rows.push(rowCells.slice(0, headerCells.length));
        i += 1;
      }
      blocks.push({ type: 'table', headers: headerCells, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        children: parseInlineMarkdown(quoteLines.join(' ')),
      });
      continue;
    }

    // Unordered list (including GFM task checkboxes `- [ ]` / `- [x]`)
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: MarkdownInlineNode[][] = [];
      const taskStates: (boolean | null)[] = [];
      let hasAnyTask = false;
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const rawBody = lines[i].trim().replace(/^[-*+]\s+/, '');
        const taskMatch = rawBody.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          hasAnyTask = true;
          taskStates.push(taskMatch[1].toLowerCase() === 'x');
          items.push(parseInlineMarkdown(taskMatch[2]));
        } else {
          taskStates.push(null);
          items.push(parseInlineMarkdown(rawBody));
        }
        i += 1;
      }
      blocks.push({
        type: 'list',
        ordered: false,
        items,
        ...(hasAnyTask ? { taskStates } : {}),
      });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: MarkdownInlineNode[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({
      type: 'paragraph',
      children: parseInlineMarkdown(paraLines.join(' ')),
    });
  }

  return blocks;
}

export function inlineNodesToText(nodes: MarkdownInlineNode[]): string {
  return nodes
    .map((node) => (node.type === 'link' ? node.label : node.value))
    .join('');
}

export function extractMarkdownHeadings(
  blocks: MarkdownBlockNode[]
): Array<{ level: 1 | 2 | 3; text: string }> {
  const headings: Array<{ level: 1 | 2 | 3; text: string }> = [];
  for (const block of blocks) {
    if (block.type === 'heading') {
      headings.push({ level: block.level, text: inlineNodesToText(block.children) });
    }
  }
  return headings;
}

export function markdownToPlainText(source: string): string {
  const blocks = parseMarkdownDocument(source);
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'heading':
      case 'paragraph':
      case 'blockquote':
        parts.push(inlineNodesToText(block.children));
        break;
      case 'list':
        parts.push(
          block.items
            .map((item, idx) => {
              const task = block.taskStates?.[idx];
              const prefix =
                task === true ? '[x] ' : task === false ? '[ ] ' : block.ordered ? `${idx + 1}. ` : '- ';
              return `${prefix}${inlineNodesToText(item)}`;
            })
            .join('\n')
        );
        break;
      case 'table':
        parts.push(
          [
            block.headers.map(inlineNodesToText).join('\t'),
            ...block.rows.map((r) => r.map(inlineNodesToText).join('\t')),
          ].join('\n')
        );
        break;
      case 'codeblock':
        parts.push(block.code);
        break;
      case 'hr':
        parts.push('---');
        break;
    }
  }
  return parts.join('\n\n');
}
