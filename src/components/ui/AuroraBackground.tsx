/**
 * UVORA — Calm Archival Ambient Canvas
 * Warm alabaster (light) / deep carbon-slate (dark) reading surface.
 * Subtle film grain prevents banding while keeping every document and tool crisp and glare-free.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#F7F6F2] dark:bg-[#0B0D12] transition-colors duration-300"
    >
      {/* Light mode: soft overhead studio daylight */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(90% 42% at 50% -12%, rgba(255,255,255,0.88) 0%, rgba(247,246,242,0) 70%)',
        }}
      />

      {/* Dark mode: gentle neutral horizon gradient */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            'radial-gradient(85% 40% at 50% -10%, rgba(148,163,184,0.07) 0%, rgba(15,118,110,0.03) 45%, transparent 74%), linear-gradient(180deg, #0D1016 0%, #0B0D12 52%, #090B0F 100%)',
        }}
      />

      {/* Subtle architectural hairlines fading smoothly at the top edge */}
      <div
        className="absolute inset-x-0 top-0 h-[420px] uv-arch-grid opacity-[0.42] dark:opacity-[0.28]"
        style={{
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Faint tactile grain */}
      <div className="absolute inset-0 uv-grain opacity-[0.02] dark:opacity-[0.03]" />
    </div>
  );
}
