/**
 * UVORA — Architectural Ambient Backdrop
 * Clean anodized-obsidian (dark) / archival-alabaster (light) plane with restrained
 * directional top illumination, faint architectural dot-grid veil, and delicate film grain.
 * Zero distracting floating bubbles or droplets competing with text or tools.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#F6F7F9] dark:bg-[#06080D] transition-colors duration-300"
    >
      {/* Subtle architectural top directional light wash — Light Mode */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(88% 48% at 50% -10%, rgba(255,255,255,0.95) 0%, rgba(246,247,249,0) 68%), radial-gradient(46% 34% at 88% 6%, rgba(37,99,235,0.045) 0%, transparent 72%), radial-gradient(42% 32% at 10% 10%, rgba(15,118,110,0.04) 0%, transparent 70%)',
        }}
      />

      {/* Subtle architectural top directional light wash — Dark Mode */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            'radial-gradient(80% 42% at 50% -8%, rgba(56,112,214,0.13) 0%, rgba(88,68,180,0.06) 38%, transparent 72%), radial-gradient(44% 30% at 86% 4%, rgba(45,212,191,0.05) 0%, transparent 70%), linear-gradient(180deg, #070A12 0%, #06080D 55%, #05070B 100%)',
        }}
      />

      {/* Ultra-fine top-band architectural grid fading gracefully into the canvas */}
      <div
        className="absolute inset-x-0 top-0 h-[560px] uv-arch-grid opacity-70 dark:opacity-55"
        style={{
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Subtle film grain eliminating gradient banding */}
      <div className="absolute inset-0 uv-grain" />
    </div>
  );
}
