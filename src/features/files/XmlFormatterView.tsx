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
  exportTextFile,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import { validateAndFormatXml } from '../../lib/files/engines/xmlEngine';

export function XmlFormatterView() {
  const capability = useMemo(() => getFileProductCapability('file-xml-formatter'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<0 | 2 | 4>(2);
  const [fileName, setFileName] = useState('formatted.xml');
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
    const raw = new TextDecoder('utf-8', { fatal: false }).decode(await record.file.arrayBuffer());
    setInput(raw);
    setSourceBytes(record.sizeBytes);
    setFileName(record.sanitizedName.replace(/\.[^.]+$/, '') + '.xml');
  };

  const result = useMemo(() => {
    if (!input.trim()) return null;
    return validateAndFormatXml(input, indent);
  }, [input, indent]);

  const output = result?.ok ? result.output : '';

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={input.length > 0}
        title="Open an .xml file — or paste XML below"
        description="Blocks <!DOCTYPE> and <!ENTITY> declarations by design to prevent external entity (XXE) and DTD expansion."
        acceptedFormatsLabel="XML, TXT"
        buttonLabel="Open XML file"
        onFilesSelected={handleFilesSelected}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={indent === 2 ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => setIndent(2)}
            >
              Pretty (2 spaces)
            </Button>
            <Button
              variant={indent === 4 ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => setIndent(4)}
            >
              Pretty (4 spaces)
            </Button>
            <Button
              variant={indent === 0 ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => setIndent(0)}
            >
              Minify
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setInput('');
              setSourceBytes(null);
            }}
            disabled={!input}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="xml-in" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Input XML
            </label>
            <textarea
              id="xml-in"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste XML markup or open an .xml file above…"
              spellCheck={false}
              className="w-full min-h-[280px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="xml-out" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Formatted output
            </label>
            <textarea
              id="xml-out"
              readOnly
              value={output}
              placeholder="Valid formatted XML appears here…"
              className="w-full min-h-[280px] rounded-[12px] border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>
        </div>

        {result && !result.ok && (
          <div
            role="alert"
            className="rounded-[12px] border border-rose-400/50 bg-rose-50/90 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-950 dark:text-rose-100"
          >
            {result.error}
          </div>
        )}

        {result?.ok && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Valid XML · Root element: &lt;{result.rootTag}&gt; · {result.elementCount.toLocaleString()} elements
          </p>
        )}
      </SurfaceCard>

      <ExportActionBar
        fileName={fileName}
        onFileNameChange={setFileName}
        outputBytes={result?.ok ? result.byteLength : 0}
        sourceBytes={sourceBytes}
        primaryLabel="Download .xml"
        disabled={!output}
        onExport={(name) => exportTextFile(output, name, 'application/xml;charset=utf-8', { sourceBytes })}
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
