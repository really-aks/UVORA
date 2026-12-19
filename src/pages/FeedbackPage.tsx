import {
  Check,
  Copy,
  Download,
  Info,
  MessageSquarePlus,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useSettings } from '../app/providers/SettingsContext';
import { Button } from '../components/ui/Button';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { copyTextSafely } from '../lib/clipboard';

type DraftMode = 'feedback' | 'problem';

const CATEGORIES = [
  'Navigation & Layout',
  'File Studio Tools',
  'Discover Directory Listing',
  'Editorial Correction',
  'Copyright / Takedown Request',
  'Search & Filtering',
  'Accessibility & Theme',
  'Other',
] as const;

const ROUTE_SUGGESTIONS = [
  '/',
  '/files',
  '/files/tools',
  '/discover',
  '/how-to',
  '/tech',
  '/explainers',
  '/editorial-policy',
  '/copyright',
  '/spaces/tools/pdf-viewer',
  '/spaces/tools/pdf-organizer',
  '/spaces/tools/pdf-markup',
  '/spaces/tools/pdf-convert',
  '/spaces/tools/csv-tsv-viewer',
  '/spaces/tools/spreadsheet-viewer',
  '/spaces/tools/document-reader',
  '/spaces/tools/image-converter',
  '/spaces/tools/zip-archive-studio',
  '/help',
  '/settings',
];

export default function FeedbackPage() {
  const [searchParams] = useSearchParams();
  const { settings, resolvedTheme } = useSettings();

  const initialRoute = searchParams.get('from') ?? '/';

  const [mode, setMode] = useState<DraftMode>('feedback');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Navigation & Layout');
  const [routePath, setRoutePath] = useState(initialRoute);
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [steps, setSteps] = useState('');
  const [includeEnv, setIncludeEnv] = useState(false);

  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [downloadDone, setDownloadDone] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isValid = summary.trim().length >= 3 && details.trim().length >= 10;

  const formattedDraft = useMemo(() => {
    const lines: string[] = [
      mode === 'problem' ? '=== UVORA PROBLEM REPORT DRAFT ===' : '=== UVORA FEEDBACK DRAFT ===',
      `Type: ${mode === 'problem' ? 'Problem Report' : 'Feature / UX Feedback'}`,
      `Category: ${category}`,
      `Page / Route: ${routePath.trim() || 'Not specified'}`,
      `Summary: ${summary.trim() || '(Not provided yet)'}`,
      '',
      'Details:',
      details.trim() || '(Not provided yet)',
    ];

    if (mode === 'problem' && steps.trim()) {
      lines.push('', 'Steps to Reproduce:', steps.trim());
    }

    if (includeEnv && typeof window !== 'undefined') {
      lines.push(
        '',
        'Opt-in Environment Context (no private user data included):',
        `- Viewport: ${window.innerWidth}x${window.innerHeight}px`,
        `- Active Theme: ${resolvedTheme} (setting: ${settings.themePreference})`,
        `- Dock Mode: ${settings.dockMode}`,
        `- Density / Text Scale: ${settings.density} / ${settings.textScale}`
      );
    }

    lines.push('', 'Generated locally in UVORA (no automatic remote transmission).');
    return lines.join('\n');
  }, [mode, category, routePath, summary, details, steps, includeEnv, resolvedTheme, settings]);

  const validateBeforeAction = (): boolean => {
    if (summary.trim().length < 3) {
      setValidationError('Please enter a short summary (at least 3 characters).');
      return false;
    }
    if (details.trim().length < 10) {
      setValidationError('Please include at least 10 characters of detail so the draft is useful.');
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handleCopyDraft = async () => {
    if (!validateBeforeAction()) return;
    const result = await copyTextSafely(formattedDraft);
    setCopyStatus(result.ok ? 'copied' : 'failed');
    if (result.ok) {
      window.setTimeout(() => setCopyStatus('idle'), 2400);
    }
  };

  const handleDownloadDraft = () => {
    if (!validateBeforeAction()) return;
    const blob = new Blob([formattedDraft], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = mode === 'problem' ? 'uvora-problem-report.txt' : 'uvora-feedback-draft.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadDone(true);
    window.setTimeout(() => setDownloadDone(false), 2400);
  };

  const handleReset = () => {
    setSummary('');
    setDetails('');
    setSteps('');
    setIncludeEnv(false);
    setValidationError(null);
    setCopyStatus('idle');
    setDownloadDone(false);
  };

  return (
    <div className="w-full max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Contact &amp; Support</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Contact &amp; Support Message Builder
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Draft a support message, bug report, or feedback note locally, then copy or download it as
          a plain-text file.
        </p>
      </div>

      {/* Honest Local-Only Notice */}
      <div className="rounded-[16px] border border-amber-500/35 bg-amber-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
        <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <span className="font-semibold">
            No remote submission endpoint is configured in V1.0.
          </span>{' '}
          Nothing typed here is sent over the network, and no support email address is fabricated.
          Never paste passwords, private keys, or sensitive personal file contents into a report
          draft.
        </p>
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-5">
        {/* Mode Switch */}
        <div role="radiogroup" aria-label="Draft type" className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'feedback', label: 'General Feedback' },
              { id: 'problem', label: 'Report a Problem' },
            ] as const
          ).map((opt) => {
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(opt.id)}
                className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'surface-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Category + Route */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="uvora-fb-category"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Category
            </label>
            <select
              id="uvora-fb-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
              className="w-full min-h-[44px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-white dark:bg-[#0D1324]">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="uvora-fb-route"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Page / Route
            </label>
            <input
              id="uvora-fb-route"
              type="text"
              list="uvora-route-suggestions"
              value={routePath}
              onChange={(e) => setRoutePath(e.target.value)}
              placeholder="/spaces/tools"
              className="w-full min-h-[44px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm font-mono text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
            <datalist id="uvora-route-suggestions">
              {ROUTE_SUGGESTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-1.5">
          <label
            htmlFor="uvora-fb-summary"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Short Summary <span className="text-red-500">*</span>
          </label>
          <input
            id="uvora-fb-summary"
            type="text"
            maxLength={140}
            value={summary}
            onChange={(e) => {
              setSummary(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder={
              mode === 'problem'
                ? 'e.g. Unit converter resets when changing category'
                : 'e.g. Add keyboard shortcut to open Tools directly'
            }
            className="w-full min-h-[44px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        {/* Details */}
        <div className="space-y-1.5">
          <label
            htmlFor="uvora-fb-details"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {mode === 'problem' ? 'What happened vs. what you expected' : 'Details & Suggestions'}{' '}
            <span className="text-red-500">*</span>
          </label>
          <textarea
            id="uvora-fb-details"
            rows={4}
            maxLength={2000}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Describe the suggestion or issue clearly…"
            className="w-full p-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        {/* Steps to reproduce (problem mode) */}
        {mode === 'problem' && (
          <div className="space-y-1.5">
            <label
              htmlFor="uvora-fb-steps"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Steps to Reproduce (optional)
            </label>
            <textarea
              id="uvora-fb-steps"
              rows={3}
              maxLength={1200}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder={'1. Open ...\n2. Tap ...\n3. Observe ...'}
              className="w-full p-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>
        )}

        {/* Opt-in Environment Info */}
        <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeEnv}
            onChange={(e) => setIncludeEnv(e.target.checked)}
            className="mt-0.5 rounded border-slate-400"
          />
          <span>
            Include non-personal display context in the draft (viewport size, theme, dock mode, and layout density). Disabled by default.
          </span>
        </label>

        {validationError && (
          <p
            role="alert"
            className="rounded-xl p-3 border border-red-500/30 bg-red-500/10 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {validationError}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            variant="primary"
            size="md"
            onClick={handleCopyDraft}
            aria-label="Copy formatted draft to clipboard"
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Draft Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Draft</span>
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="md"
            onClick={handleDownloadDraft}
            aria-label="Download formatted draft as text file"
          >
            {downloadDone ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Downloaded .txt</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download .txt</span>
              </>
            )}
          </Button>

          <Button variant="ghost" size="md" onClick={handleReset}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>

        {copyStatus === 'failed' && (
          <div className="rounded-xl surface-subtle p-3.5 space-y-2 border border-amber-500/30">
            <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
              Clipboard access was blocked by your browser. Select and copy the draft below manually, or use Download .txt.
            </p>
          </div>
        )}
      </SurfaceCard>

      {/* Live Plain-Text Draft Preview */}
      <SurfaceCard variant="solid" className="p-5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Live Plain-Text Draft Preview
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {isValid ? 'Ready to copy or download' : 'Add summary & details'}
          </span>
        </div>
        <textarea
          readOnly
          aria-label="Formatted feedback draft preview"
          rows={10}
          value={formattedDraft}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full p-3.5 rounded-xl surface-subtle border border-slate-900/10 dark:border-white/10 font-mono text-xs text-[#0A1124] dark:text-slate-200 leading-relaxed"
        />
      </SurfaceCard>
    </div>
  );
}
