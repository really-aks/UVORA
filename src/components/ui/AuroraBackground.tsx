/**
 * BitChord-Inspired Dreamy Atmospheric Aurora Backdrop
 * Pure radial gradients with calm obsidian depth in dark mode and airy
 * pearlescent crystal tints in light mode (zero expensive blur animations).
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden select-none bg-[#F1F5FB] dark:bg-[#060811] transition-colors duration-300"
    >
      {/* DARK MODE: Velvety BitChord Obsidian + Soft Ambient Aurora Blooms */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(70% 50% at 15% 6%, rgba(124, 58, 237, 0.26) 0%, rgba(79, 70, 229, 0.09) 42%, transparent 72%)',
            'radial-gradient(65% 48% at 88% 12%, rgba(6, 182, 212, 0.22) 0%, rgba(37, 99, 235, 0.11) 44%, transparent 74%)',
            'radial-gradient(60% 44% at 50% 92%, rgba(37, 99, 235, 0.18) 0%, rgba(124, 58, 237, 0.08) 46%, transparent 74%)',
            'linear-gradient(180deg, #070A16 0%, #05070F 55%, #060914 100%)',
          ].join(', '),
        }}
      />

      {/* LIGHT MODE: Serene Pearlescent Alabaster + Soft Prismatic Tints */}
      <div
        className="block dark:hidden absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(68% 48% at 14% 6%, rgba(139, 92, 246, 0.14) 0%, rgba(99, 102, 241, 0.04) 44%, transparent 74%)',
            'radial-gradient(64% 46% at 88% 10%, rgba(6, 182, 212, 0.14) 0%, rgba(56, 189, 248, 0.05) 46%, transparent 74%)',
            'radial-gradient(60% 42% at 50% 94%, rgba(59, 130, 246, 0.1) 0%, transparent 72%)',
            'linear-gradient(180deg, #F6F9FE 0%, #F1F5FB 52%, #EDF3FA 100%)',
          ].join(', '),
        }}
      />
    </div>
  );
}
