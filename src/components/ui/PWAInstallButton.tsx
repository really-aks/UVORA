import { CheckCircle2, Download, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { GlassModal } from './GlassModal';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

/**
 * Progressive Web App install control.
 * Supports Chromium beforeinstallprompt directly and provides an iOS Safari Add-to-Home-Screen guide.
 */
export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (isInstalled) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Installed as app</span>
      </div>
    );
  }

  const handleClick = async () => {
    if (canInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        setStatusMessage('UVORA added to your device.');
      } else if (outcome === 'dismissed') {
        setStatusMessage('Install dismissed — you can install anytime here.');
      }
      return;
    }
    setIosGuideOpen(true);
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            compact
              ? 'px-3 py-1.5 text-xs bg-[#0F172A] dark:bg-[#E2ECFF] text-white dark:text-[#05070C]'
              : 'min-h-[40px] px-4 py-2 text-xs bg-[#0F172A] dark:bg-[#E2ECFF] text-white dark:text-[#05070C] hover:opacity-90'
          }`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{canInstall ? 'Install UVORA app' : isIOS ? 'Add to Home Screen' : 'Install guide'}</span>
        </button>
        {statusMessage && (
          <span role="status" aria-live="polite" className="text-xs text-[#46536B] dark:text-[#94A3B8]">
            {statusMessage}
          </span>
        )}
      </div>

      <GlassModal
        isOpen={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        ariaLabel="Install UVORA on your device"
        maxWidthClass="sm:max-w-md"
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="uv-spec-label text-blue-600 dark:text-blue-300">Offline App</p>
              <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                Install UVORA
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              aria-label="Close install guide"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#525D70] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-[#46536B] dark:text-[#A4B0C2] leading-relaxed">
            Install UVORA for instant launch, standalone window framing, and cached offline access to your local File Studio tools.
          </p>

          <ol className="space-y-2.5 text-sm text-[#1E293B] dark:text-[#E2E8F0]">
            {isIOS ? (
              <>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tap the <Share2 className="inline w-3.5 h-3.5 mx-0.5" aria-hidden="true" /> <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Scroll and choose <strong>Add to Home Screen</strong>.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Tap <strong>Add</strong> to pin UVORA with its standalone icon.</span>
                </li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Open your browser&apos;s address bar or menu icon.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Select <strong>Install UVORA</strong> or <strong>Install app</strong>.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Local File Studio files always stay inside browser memory.</span>
                </li>
              </>
            )}
          </ol>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="min-h-[38px] px-4 rounded-full text-xs font-semibold border border-[#0B1120]/15 dark:border-white/15 text-[#0B1120] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </GlassModal>
    </>
  );
}
