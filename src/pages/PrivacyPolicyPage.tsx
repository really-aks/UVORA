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
      'Stores locally saved bookmarks, custom collections, reading history, and optional user-saved text file snapshots (binary files remain RAM-only) from workspace routes.',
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
          Effective December 23, 2026
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
          Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Plain-language description of how UVORA V1.0 handles files, browser storage, and external
          font requests.
        </p>
      </header>

      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed border-l-2 border-slate-300 dark:border-white/20 pl-3.5">
        UVORA is operated independently under the public name UVORA (“the Operator”) and applies the
        laws of India, subject to legally required jurisdictional exceptions. For privacy, grievance,
        or data requests, email{' '}
        <a
          href="mailto:uvora.contact@gmail.com"
          className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-4"
        >
          uvora.contact@gmail.com
        </a>
        . This policy describes actual product practices.
      </p>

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
            2. No Accounts, Advertising, or Cross-Site Tracking
          </h2>
          <p>
            UVORA V1.0 has no user accounts, no cloud file storage, no advertising scripts, and no
            third-party behavioral or cross-site analytics trackers. (See Section 6 for aggregate,
            cookie-free Cloudflare Web Analytics.) However, browser-local processing does not mean
            absolute network anonymity: loading the website itself sends standard HTTP request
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
            Unicode PDF exports fetch an open-licensed font (<code className="font-mono text-xs">NotoSans-Regular.ttf</code>)
            same-origin from UVORA’s host rather than from a third party. A same-origin service
            worker (<code className="font-mono text-xs">uvora-shell-v2</code>) caches core app-shell
            files and visited static assets to help screens reopen reliably; it skips{' '}
            <code className="font-mono text-xs">/api/</code> and cross-origin requests. UVORA does
            not claim guaranteed full offline operation on first visit or for uncached routes and
            external links.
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
            5. Contact Us &amp; Feedback Form Submissions
          </h2>
          <p>
            Unlike File &amp; Document Studio (which runs strictly in local browser memory), using
            the <Link to="/contact" className="underline underline-offset-4">Contact Us</Link> or{' '}
            <Link to="/feedback" className="underline underline-offset-4">Feedback</Link> forms
            submits the details you choose to enter to UVORA’s serverless API endpoints (
            <code className="font-mono text-xs">/api/contact</code> and{' '}
            <code className="font-mono text-xs">/api/feedback</code>) hosted on Cloudflare Pages
            Functions:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm">
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Information collected:</strong>{' '}
              Optional name, reply email (required on Contact Us; optional on Feedback), enquiry or
              feedback category, optional subject/summary, message text, optional reproduction steps,
              originating page/tool route, submission timestamp, and pre-selected (opt-out) concise
              browser context on Feedback (browser family, OS family, and viewport size — uncheck
              before submitting to omit). For abuse protection, request IPs are HMAC/SHA-256 hashed
              using temporary or environment-held secrets and are not stored in raw form. Client
              idempotency keys are stored only as SHA-256 hashes to prevent accidental duplicate
              records. Uploaded file contents, filenames, document metadata, and passwords are never
              collected automatically.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Purpose:</strong> Receiving,
              reviewing, responding to, and resolving enquiries, bug reports, product feedback, and
              editorial, copyright, or privacy requests.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                Database storage &amp; optional notifications:
              </strong>{' '}
              When the operator binds the <code className="font-mono text-xs">UVORA_DB</code>{' '}
              Cloudflare D1 database, valid Contact and Feedback submissions are stored persistently
              in Cloudflare D1 (a Cloudflare serverless SQL database) and viewed only by the site
              operator inside the password-protected <code className="font-mono text-xs">/admin</code>{' '}
              inbox, along with optional private administrator notes. Public visitors receive zero
              cookies; a strict <code className="font-mono text-xs">HttpOnly; Secure; SameSite=Strict</code>{' '}
              session cookie (<code className="font-mono text-xs">__Host-uvora_admin_session</code>)
              is issued exclusively when the administrator signs in to{' '}
              <code className="font-mono text-xs">/admin</code>. An operator-configured transactional
              email provider (supported adapters: Resend or Brevo) may optionally send a plain-text
              notification after storage succeeds; optional bot verification may use Cloudflare
              Turnstile if enabled. On deployed Cloudflare Pages hosts,{' '}
              <code className="font-mono text-xs">UVORA_DB</code> database storage is required —
              there is no email-only or in-memory fallback. If{' '}
              <code className="font-mono text-xs">UVORA_DB</code> is unbound (such as in Preview
              deployments) or unavailable, the endpoint returns HTTP 503 (
              <code className="font-mono text-xs">STORAGE_UNAVAILABLE</code>) before reading the
              request body and preserves your draft locally. If storage succeeds and an optional
              email notification fails, your saved submission remains in Cloudflare D1. Static or
              local preview environments without serverless API support do not run Cloudflare Pages
              Functions; messages can still be copied or downloaded locally.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                Operational governance &amp; deletion audit records:
              </strong>{' '}
              Manual administrator actions record minimal operational logs in Cloudflare D1:{' '}
              <code className="font-mono text-xs">deletion_events</code> (written on individual
              record deletion) stores a SHA-256 hash of the submission ID (a hashed identifier,
              not the raw ID), submission type, category, deleted note count, fixed action/reason
              code, source (<code className="font-mono text-xs">admin_manual</code>), nullable run
              reference, and timestamp; <code className="font-mono text-xs">governance_events</code>{' '}
              (written when a legal hold is set or released) stores a SHA-256 hash of the
              submission ID, type, category, action, sanitized operator-supplied hold reason
              (operators are instructed not to enter personal data), source, and timestamp. Neither
              table stores message text, names, emails, subjects, private notes, raw submission IDs,
              or IP addresses. Two additional schema tables (
              <code className="font-mono text-xs">cleanup_runs</code> and{' '}
              <code className="font-mono text-xs">retention_locks</code>) exist for isolated
              dry-run cleanup testing only; automatic scheduled cleanup is not connected to
              Production and is not enabled. Because hashed identifiers and operator reason text
              exist, these records are described as minimal operational/pseudonymous records rather
              than anonymous data.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Retention period:</strong>{' '}
              Contact and Feedback submissions stored in Cloudflare D1 are kept for a{' '}
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                minimum of 28 days after an issue is marked solved
              </strong>
              . This 28-day period is a minimum retention commitment — not an automatic deletion
              date. Automatic deletion remains disabled, and records stay stored until reviewed and
              manually removed after the minimum period. Legal holds, protected categories (privacy
              and copyright submissions), and applicable legal obligations are preserved. Inbound
              emails sent directly to{' '}
              <code className="font-mono text-xs">uvora.contact@gmail.com</code> (and any optional
              outbound server notification emails or provider logs, if enabled separately) are
              governed by the respective mailbox and provider retention settings outside D1.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                Privacy &amp; grievance requests:
              </strong>{' '}
              You may submit a privacy, data, or grievance request by emailing{' '}
              <a
                href="mailto:uvora.contact@gmail.com"
                className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-4"
              >
                uvora.contact@gmail.com
              </a>{' '}
              or using the{' '}
              <Link to="/contact?from=/privacy" className="underline underline-offset-4">
                Contact Us form
              </Link>{' '}
              (select “Privacy request”) when the submission service is active. Direct email is a
              separate inbound channel from optional automated notification emails sent by the
              server.
            </li>
            <li>
              <strong className="text-[#0F141E] dark:text-[#F4F6F9]">
                Governing law &amp; jurisdiction:
              </strong>{' '}
              This policy is governed by the laws of India. Subject to legally required
              jurisdictional exceptions, privacy-related disputes fall under the jurisdiction of the
              courts in Chennai, Tamil Nadu, India.
            </li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-slate-200 dark:border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            6. Privacy-First Analytics
          </h2>
          <p>
            Custom in-app event telemetry remains <strong className="text-[#0F141E] dark:text-[#F4F6F9]">disabled by default</strong> in
            UVORA V1.0. For aggregate traffic and performance metrics (page views and Core Web
            Vitals), UVORA’s Content Security Policy permits Cloudflare Pages’ automatic{' '}
            <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Cloudflare Web Analytics</strong>{' '}
            integration when enabled on the deployed host. Cloudflare Web Analytics operates without
            cookies, <code className="font-mono text-xs">localStorage</code>, or cross-site
            fingerprinting, and its presence on any live deployment depends on the host
            configuration and the visitor’s browser privacy settings.
          </p>
          <p>
            UVORA never transmits file contents, filenames, document metadata, passwords, email
            addresses, raw search queries, or form message text to analytics. Application error
            boundaries write sanitized diagnostic codes only to your browser’s local console; no
            remote error-reporting service is configured.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-200 dark:border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            7. Clearing Your Data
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
