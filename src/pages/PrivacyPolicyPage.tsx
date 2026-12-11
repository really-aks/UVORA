import { HardDrive, Shield } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

const STORAGE_KEYS = [
  {
    key: 'uvora_library_v1',
    purpose: 'Stores your saved bookmarks, custom collections, reading history, and Education lesson completion state.',
  },
  {
    key: 'uvora_settings_v1',
    purpose: 'Stores your theme preference, accent color, density, text size, accessibility toggles, dock mode, and search preferences.',
  },
  {
    key: 'uvora_recent_searches_v1',
    purpose: 'Stores optional recent search terms for quick recall. Can be disabled or cleared in Settings.',
  },
  {
    key: 'uvora_theme_v1',
    purpose: 'Legacy theme preference key retained only for clean migration into uvora_settings_v1.',
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Informational Notice</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Privacy Policy Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Plain-language description of how this client-side UVORA build handles browser data.
        </p>
      </div>

      {/* Draft Disclaimer */}
      <div className="rounded-[16px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
        <strong>Informational draft:</strong> This document accurately reflects the current local-only client architecture of UVORA. It has not been reviewed by legal counsel and makes no formal regulatory certification claims.
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            1. No Accounts, No Server Tracking
          </h2>
          <p>
            UVORA currently operates as a client-side web application with no user accounts, no cloud database sync, no advertising SDKs, and no third-party behavioral analytics trackers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            2. Interactive Browser Tools
          </h2>
          <p>
            All text transformations, JSON inspections, unit conversions, encoding/UUID operations, color contrast checks, calculations, and Markdown previews execute locally inside your browser. Inputs you enter in tools are not sent to a remote UVORA server.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            3. Local Browser Storage Keys
          </h2>
          <p>
            To preserve your preferences and Library between visits on the same device, UVORA writes only to its own namespaced <code className="font-mono text-xs">localStorage</code> keys:
          </p>
          <div className="space-y-2">
            {STORAGE_KEYS.map((item) => (
              <div key={item.key} className="rounded-xl surface-subtle p-3.5">
                <p className="font-mono text-xs font-semibold text-[#0A1124] dark:text-white">
                  {item.key}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.purpose}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            4. Inspecting and Clearing Your Data
          </h2>
          <p>
            You remain in full control of local data. You can view the exact byte size of each UVORA storage key and clear search history, reading history, saved library items, or all UVORA browser storage at any time from Settings.
          </p>
          <div className="pt-1">
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
            >
              <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Privacy &amp; Storage in Settings</span>
            </Link>
          </div>
        </section>
      </SurfaceCard>
    </div>
  );
}
