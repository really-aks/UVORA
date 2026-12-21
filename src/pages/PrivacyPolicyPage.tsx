import { HardDrive } from 'lucide-react';
import { Link } from 'react-router';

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
    key: 'uvora_studio_prefs_v1',
    purpose:
      'Stores your pinned File & Document Studio tools and recently opened tools locally in this browser.',
  },
  {
    key: 'uvora_reading_list_v1',
    purpose:
      'Stores saved articles and reading-list bookmarks across How-To guides, Tech briefings, and Explainers locally in this browser.',
  },
  {
    key: 'uvora_chunk_reload_guard_v1 (sessionStorage)',
    purpose:
      'Prevents reload loops during lazy-loaded route recovery after a new deployment; cleared automatically when the tab closes.',
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <article className="w-full max-w-3xl space-y-8 pb-14 uv-enter">
      <header className="border-t-2 border-[#0F766E] dark:border-[#2DD4BF] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0F766E] dark:text-[#2DD4BF]">
          Effective December 19, 2026
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
          Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Plain-language description of how UVORA V1.0 handles files, browser storage, and external
          font requests.
        </p>
      </header>

      <div className="rounded-[10px] border border-[#B45309]/30 dark:border-[#FBBF24]/30 border-t-2 border-t-[#B45309] dark:border-t-[#FBBF24] bg-white dark:bg-[#11151E] px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Informational draft notice:</strong>{' '}
        This policy documents UVORA’s actual client-side implementation as of V1.0. Operator entity
        details, governing jurisdiction, and a verified privacy contact channel must be supplied and
        reviewed with qualified legal counsel before operating under regulated jurisdictions.
      </div>

      <div className="space-y-8 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            1. Browser-Local File Processing (RAM Only)
          </h2>
          <p>
            Every active tool in File &amp; Document Studio processes your files strictly inside
            your browser’s temporary memory (RAM). Files you open, inspect, edit, convert, compare,
            or package into ZIP archives are <strong className="text-[#0F141E] dark:text-[#F4F6F9]">never uploaded</strong> to a UVORA server.
            Closing or refreshing the tab clears active in-memory files.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            2. No Accounts, Advertising, or Analytics Trackers
          </h2>
          <p>
            UVORA V1.0 has no user accounts, no cloud file storage, no advertising scripts, and no
            third-party behavioral analytics trackers. However, browser-local processing does not
            mean absolute network anonymity: loading the website itself sends standard HTTP request
            metadata (such as IP address, browser user agent, and requested page path) to the static
            hosting provider (Cloudflare Pages).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            3. External Font Stylesheets &amp; Offline Caching
          </h2>
          <p>
            To load typography (<code className="font-mono text-xs">Bricolage Grotesque</code>,{' '}
            <code className="font-mono text-xs">Plus Jakarta Sans</code>,{' '}
            <code className="font-mono text-xs">Newsreader</code>, and{' '}
            <code className="font-mono text-xs">JetBrains Mono</code>),{' '}
            <code className="font-mono text-xs">index.html</code> currently requests stylesheet and
            font assets from Google Fonts (<code className="font-mono text-xs">fonts.googleapis.com</code>{' '}
            and <code className="font-mono text-xs">fonts.gstatic.com</code>). Like any standard web
            asset request, your browser sends standard HTTP metadata (such as IP address and user
            agent) to Google’s font CDN. No file contents or user inputs are ever shared in those
            requests.
          </p>
          <p>
            A same-origin service worker caches core application shell files to help previously
            visited screens reopen more reliably, but UVORA does not claim guaranteed full offline
            operation on first visit or for uncached routes and external links.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            4. Local Browser Storage Keys
          </h2>
          <p>
            UVORA writes only to the following namespaced{' '}
            <code className="font-mono text-xs">localStorage</code> and{' '}
            <code className="font-mono text-xs">sessionStorage</code> keys in your browser (zero
            IndexedDB databases are created):
          </p>
          <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
            {STORAGE_KEYS.map((item) => (
              <div key={item.key} className="py-3.5 space-y-1">
                <p className="font-mono text-xs font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
                  {item.key}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.purpose}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 border-t border-slate-200 dark:border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            5. Clearing Your Data
          </h2>
          <p>
            You can inspect byte usage and clear saved local data at any time from Settings or via
            your browser’s site-data controls.
          </p>
          <div className="pt-1">
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4"
            >
              <HardDrive className="w-4 h-4" aria-hidden="true" />
              <span>Open Privacy &amp; Storage in Settings</span>
            </Link>
          </div>
        </section>
      </div>
    </article>
  );
}
