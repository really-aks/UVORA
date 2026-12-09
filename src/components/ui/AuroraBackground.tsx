/**
 * Ambient Aurora Atmosphere Layer
 * Uses pure GPU-friendly radial gradients (no animated blur filters)
 * to create rich midnight-navy / violet / electric-blue / cyan depth
 * in Dark mode and crisp luminous daylight crystal atmosphere in Light mode.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden select-none bg-[#EEF3FB] dark:bg-[#050814] transition-colors duration-300"
    >
      {/* Dark Mode: Deep Obsidian & Navy base + sculpted Aurora arcs */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, #050814 0%, #080F24 45%, #060B1A 100%)',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0 aurora-ambient-breath"
        style={{
          backgroundImage: [
            'radial-gradient(66% 44% at 12% 4%, rgba(139, 92, 246, 0.26) 0%, rgba(79, 70, 229, 0.09) 42%, transparent 74%)',
            'radial-gradient(58% 42% at 88% 8%, rgba(6, 182, 212, 0.22) 0%, rgba(37, 99, 235, 0.1) 46%, transparent 76%)',
            'radial-gradient(56% 36% at 50% 38%, rgba(37, 99, 235, 0.15) 0%, rgba(139, 92, 246, 0.05) 48%, transparent 72%)',
            'radial-gradient(60% 44% at 84% 86%, rgba(124, 58, 237, 0.17) 0%, rgba(6, 182, 212, 0.06) 44%, transparent 76%)',
            'radial-gradient(48% 36% at 14% 82%, rgba(6, 182, 212, 0.11) 0%, transparent 70%)',
          ].join(', '),
        }}
      />

      {/* Light Mode: Airy Daylight Crystal with subtle atmospheric color refraction */}
      <div
        className="block dark:hidden absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, #F5F8FE 0%, #EEF3FB 48%, #F3F6FC 100%)',
        }}
      />
      <div
        className="block dark:hidden absolute inset-0 aurora-ambient-breath"
        style={{
          backgroundImage: [
            'radial-gradient(64% 44% at 10% 4%, rgba(139, 92, 246, 0.14) 0%, rgba(79, 70, 229, 0.04) 46%, transparent 74%)',
            'radial-gradient(58% 42% at 88% 8%, rgba(6, 182, 212, 0.14) 0%, rgba(37, 99, 235, 0.05) 48%, transparent 76%)',
            'radial-gradient(52% 36% at 50% 42%, rgba(56, 189, 248, 0.09) 0%, transparent 72%)',
            'radial-gradient(56% 40% at 82% 88%, rgba(139, 92, 246, 0.09) 0%, transparent 72%)',
          ].join(', '),
        }}
      />

      {/* Subtle architectural top spectrum refraction hairline */}
      <div
        className="absolute inset-x-0 top-0 h-px opacity-85 dark:opacity-70"
        style={{
          background:
            'linear-gradient(90deg, transparent 4%, rgba(139, 92, 246, 0.55) 28%, rgba(37, 99, 235, 0.65) 52%, rgba(6, 182, 212, 0.55) 76%, transparent 96%)',
        }}
      />
    </div>
  );
}
