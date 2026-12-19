import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  formatFileBytes,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import { decodeBase64Utf8, encodeBase64Utf8 } from '../../lib/tools/developerTools';

type Base64Mode = 'encode-text' | 'decode-text' | 'encode-file';

function bytesToBase64(bytes: Uint8Array, urlSafe: boolean): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  let out = btoa(binary);
  if (urlSafe) {
    out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  return out;
}

export function Base64UtilityView() {
  const capability = useMemo(() => getFileProductCapability('file-base64-utility'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [mode, setMode] = useState<Base64Mode>('encode-text');
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [fileName, setFileName] = useState('base64-output.txt');
  const [sourceName, setSourceName] = useState('');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [error, setError] = useState<StructuredFileError | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;
    try {
      const bytes = new Uint8Array(await record.file.arrayBuffer());
      const encoded = bytesToBase64(bytes, urlSafe);
      setSourceName(record.originalName);
      setSourceBytes(record.sizeBytes);
      setFileName(`${record.sanitizedName}.b64.txt`);
      setFileBase64(encoded);
      setMode('encode-file');
    } catch {
      setError(createStructuredFileError('UNKNOWN_ERROR', 'Could not encode file bytes to Base64.'));
    }
  };

  const textResult = useMemo(() => {
    if (mode === 'encode-file') return null;
    if (!input) return { ok: true, output: '' };
    return mode === 'encode-text'
      ? encodeBase64Utf8(input, urlSafe)
      : decodeBase64Utf8(input);
  }, [mode, input, urlSafe]);

  const output = mode === 'encode-file' ? fileBase64 : textResult?.ok ? textResult.output ?? '' : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Base64 mode">
        <Button
          variant={mode === 'encode-text' ? 'tinted' : 'secondary'}
          size="sm"
          onClick={() => setMode('encode-text')}
          aria-pressed={mode === 'encode-text'}
        >
          Encode UTF-8 text
        </Button>
        <Button
          variant={mode === 'decode-text' ? 'tinted' : 'secondary'}
          size="sm"
          onClick={() => setMode('decode-text')}
          aria-pressed={mode === 'decode-text'}
        >
          Decode Base64
        </Button>
        <Button
          variant={mode === 'encode-file' ? 'tinted' : 'secondary'}
          size="sm"
          onClick={() => setMode('encode-file')}
          aria-pressed={mode === 'encode-file'}
        >
          File to Base64 (≤ 2 MB)
        </Button>
      </div>

      {mode === 'encode-file' && (
        <FileDropzoneIntake
          policy={policy}
          compact={Boolean(fileBase64)}
          title="Select a small file to encode as Base64"
          description="Capped at 2 MB because Base64 expands output size by roughly 33%. Base64 is encoding, not encryption."
          acceptedFormatsLabel="Any file up to 2 MB"
          buttonLabel="Choose file"
          onFilesSelected={handleFilesSelected}
        />
      )}

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
            {mode !== 'decode-text' && (
              <label className="inline-flex min-h-[38px] items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={urlSafe}
                  onChange={(e) => setUrlSafe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                URL-safe alphabet (Base64URL)
              </label>
            )}
            <span className="text-slate-500 dark:text-slate-400">
              Encoding only — Base64 is not encryption.
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setInput('');
              setFileBase64('');
              setSourceName('');
              setSourceBytes(null);
            }}
            disabled={!input && !fileBase64}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear
          </Button>
        </div>

        {mode !== 'encode-file' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="b64-in" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {mode === 'encode-text' ? 'UTF-8 text input' : 'Base64 / Base64URL input'}
              </label>
              <textarea
                id="b64-in"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === 'encode-text'
                    ? 'Enter text (supports Unicode and emoji)…'
                    : 'Paste Base64 or Base64URL string to decode…'
                }
                spellCheck={false}
                className="w-full min-h-[220px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="b64-out" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {mode === 'encode-text' ? 'Base64 output' : 'Decoded UTF-8 text'}
              </label>
              <textarea
                id="b64-out"
                readOnly
                value={output}
                className="w-full min-h-[220px] rounded-[12px] border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {sourceName && sourceBytes !== null && (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Source: {sourceName} ({formatFileBytes(sourceBytes)}) → Base64 length:{' '}
                {fileBase64.length.toLocaleString()} chars (~33% expansion)
              </p>
            )}
            <label htmlFor="b64-file-out" className="sr-only">
              Encoded file Base64 output
            </label>
            <textarea
              id="b64-file-out"
              readOnly
              value={fileBase64.length > 100_000 ? `${fileBase64.slice(0, 100_000)}\n…(preview truncated; download full output below)` : fileBase64}
              placeholder="Select a file above to generate Base64 output…"
              className="w-full min-h-[220px] rounded-[12px] border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-3 font-mono text-xs break-all"
            />
          </div>
        )}

        {textResult && !textResult.ok && (
          <div
            role="alert"
            className="rounded-[12px] border border-rose-400/50 bg-rose-50/90 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-950 dark:text-rose-100"
          >
            {textResult.error}
          </div>
        )}
      </SurfaceCard>

      <ExportActionBar
        fileName={fileName}
        onFileNameChange={setFileName}
        outputBytes={new TextEncoder().encode(output).byteLength}
        sourceBytes={sourceBytes}
        primaryLabel="Download .txt"
        disabled={!output}
        onExport={(name) => exportTextFile(output, name, 'text/plain;charset=utf-8', { sourceBytes })}
        onCopy={
          output
            ? async () => {
                try {
                  await navigator.clipboard.writeText(output);
                  return true;
                } catch {
                  return false;
                }
              }
            : undefined
        }
      />
    </div>
  );
}
