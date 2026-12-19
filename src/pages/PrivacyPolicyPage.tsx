import { HardDrive, Shield } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

const STORAGE_KEYS = [
  {
    key: 'uvora_settings_v1',
    purpose:
      'Stores your theme preference, accent color, layout density, text size, accessibility toggles, dock mode, and search preferences.',
  },
  {
    key: 'uvora_theme_v1',
    purpose:
      'Stores the initial light/dark theme mode read at page load to prevent visual flashing.',
  },
  {
    key: 'uvora_library_v1',
    purpose:
      'Stores locally saved bookmarks, custom collections, and reading history from legacy workspace routes.',
  },
  {
    key: 'uvora_recent_searches_v1',
    purpose:
      'Stores optional recent search terms inside your browser. Can be cleared anytime in Settings.',
  },
  {
    key: 'uvora_notes_v1',
    purpose:
      'Stores notes created inside the legacy Quick Notes tool locally on your device.',
  },
  {
    key: 'uvora_focus_v1',
    purpose:
      'Stores tasks and timer preferences created inside the legacy Focus Timer tool locally on your device.',
  },
  {
    key: 'uvora_flashcards_v1',
    purpose:
      'Stores custom study flashcards created inside the legacy Education view locally on your device.',
  },
  {
    key: 'uvora_discover_shortlist_v1',
    purpose:
      'Stores products you bookmark inside the Discover directory locally on your device.',
  },
  {
    key: 'uvora_howto_progress_v1',
    purpose:
      'Stores optional step-completion checkmarks inside How-To guides locally in this browser.',
  },
  {
    key: 'uvora_chunk_reload_guard_v1 (sessionStorage)',
    purpose:
      'Prevents reload loops during lazy-loaded route recovery after a new deployment; cleared automatically when the tab closes.',
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <Shield className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Effective December 19, 2026</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Plain-language description of how UVORA V1.0 handles files, browser storage, and external
          font requests.
        </p>
      </div>

      <div className="rounded-[16px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
        <strong>Informational notice:</strong> This policy reflects UVORA’s actual client-side
        implementation. Review with qualified legal counsel before operating under regulated
        jurisdictions.
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            1. Browser-Local File Processing (RAM Only)
          </h2>
          <p>
            Every active tool in File &amp; Document Studio processes your files strictly inside
            your browser’s temporary memory (RAM). Files you open, inspect, edit, convert, compare,
            or package into ZIP archives are <strong>never uploaded</strong> to a UVORA server.
            Closing or refreshing the tab clears active in-memory files.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            2. No Accounts, Advertising, or Analytics Trackers
          </h2>
          <p>
            UVORA V1.0 has no user accounts, no cloud file storage, no advertising scripts, and no
            third-party behavioral analytics trackers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            3. External Font Stylesheets
          </h2>
          <p>
            To load typography (<code>Bricolage Grotesque</code>, <code>Plus Jakarta Sans</code>,
            and <code>JetBrains Mono</code>), <code>index.html</code> currently requests stylesheet
            and font assets from Google Fonts (<code>fonts.googleapis.com</code> and{' '}
            <code>fonts.gstatic.com</code>). Like any standard web asset request, your browser sends
            standard HTTP metadata (such as IP address and user agent) to Google’s font CDN. No
            file contents or user inputs are ever shared in those requests.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            4. Local Browser Storage Keys
          </h2>
          <p>
            UVORA writes only to the following namespaced <code>localStorage</code> keys in your
            browser:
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
            5. Clearing Your Data
          </h2>
          <p>
            You can inspect byte usage and clear saved local data at any time from Settings or via
            your browser’s site-data controls.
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
