import { ACTIVE_FILE_STUDIO_PRODUCTS, type FileProductCapability } from './core/capabilityRegistry';

function matchByRoute(routePath: string): FileProductCapability | undefined {
  return ACTIVE_FILE_STUDIO_PRODUCTS.find((p) => p.routePath === routePath);
}

/**
 * Matches a browser File object (extension or MIME type) to the best local File Studio tool(s).
 * Never uploads or reads file bytes — only inspects filename extension and declared MIME type.
 */
export function matchStudioToolsForFile(file: { name: string; type?: string }): FileProductCapability[] {
  const lower = file.name.toLowerCase();
  const ext = lower.includes('.') ? lower.split('.').pop() ?? '' : '';
  const mime = (file.type ?? '').toLowerCase();

  const picks: string[] = [];

  if (ext === 'pdf' || mime === 'application/pdf') {
    picks.push(
      '/spaces/tools/pdf-viewer',
      '/spaces/tools/pdf-organizer',
      '/spaces/tools/pdf-markup',
      '/spaces/tools/pdf-convert'
    );
  } else if (ext === 'csv' || ext === 'tsv' || mime.includes('csv') || mime.includes('tab-separated')) {
    picks.push('/spaces/tools/csv-tsv-viewer', '/spaces/tools/spreadsheet-viewer');
  } else if (ext === 'xlsx' || ext === 'xls' || ext === 'ods' || mime.includes('spreadsheet')) {
    picks.push('/spaces/tools/spreadsheet-viewer', '/spaces/tools/csv-tsv-viewer');
  } else if (ext === 'docx' || ext === 'doc' || ext === 'rtf' || ext === 'odt') {
    picks.push('/spaces/tools/document-reader', '/spaces/tools/text-viewer');
  } else if (ext === 'json' || ext === 'jsonl' || mime.includes('json')) {
    picks.push('/spaces/tools/json-formatter', '/spaces/tools/text-viewer');
  } else if (ext === 'xml' || ext === 'svg' || ext === 'xhtml' || mime.includes('xml')) {
    picks.push('/spaces/tools/xml-formatter', '/spaces/tools/text-viewer');
  } else if (ext === 'zip' || mime.includes('zip')) {
    picks.push('/spaces/tools/zip-archive-studio', '/spaces/tools/file-inspector-hash');
  } else if (
    ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'ico'].includes(ext) ||
    mime.startsWith('image/')
  ) {
    picks.push('/spaces/tools/image-converter', '/spaces/tools/image-inspector');
  } else if (
    ['txt', 'md', 'markdown', 'log', 'ini', 'yaml', 'yml', 'toml', 'sql', 'js', 'ts', 'css', 'html', 'py'].includes(ext) ||
    mime.startsWith('text/')
  ) {
    picks.push('/spaces/tools/text-viewer', '/spaces/tools/text-utilities', '/spaces/tools/file-compare');
  }

  // Always offer cryptographic inspection as a truthful universal fallback
  picks.push('/spaces/tools/file-inspector-hash');

  const seen = new Set<string>();
  const resolved: FileProductCapability[] = [];
  for (const path of picks) {
    if (seen.has(path)) continue;
    seen.add(path);
    const product = matchByRoute(path);
    if (product) resolved.push(product);
  }
  return resolved.slice(0, 4);
}
