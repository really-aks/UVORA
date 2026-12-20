/**
 * Apple Liquid Glass Atmospheric Backdrop with Floating Water Droplets
 * - Soft luminous ambient refraction pools behind translucent glass panes so
 *   `backdrop-filter: blur() saturate()` visibly refracts subtle shifting color.
 * - Realistic condensation water droplets with specular top-left highlights,
 *   caustic bottom bounce rims, and gentle GPU-composited floating animations.
 * - Automatically paused under `prefers-reduced-motion: reduce` / `[data-motion="reduce"]`
 *   and toned down when `[data-glass="reduced"]` is enabled in Settings.
 */

interface DropletSpec {
  id: string;
  size: number;
  left: string;
  top: string;
  duration: string;
  delay: string;
  variant: 'drift' | 'float' | 'slide';
  mobileHidden?: boolean;
}

const WATER_DROPLETS: DropletSpec[] = [
  { id: 'd1', size: 120, left: '6%', top: '14%', duration: '18s', delay: '0s', variant: 'float' },
  { id: 'd2', size: 46, left: '19%', top: '26%', duration: '14s', delay: '-4s', variant: 'drift' },
  { id: 'd3', size: 22, left: '13%', top: '48%', duration: '11s', delay: '-2s', variant: 'slide' },
  { id: 'd4', size: 164, left: '78%', top: '10%', duration: '22s', delay: '-6s', variant: 'float' },
  { id: 'd5', size: 36, left: '89%', top: '34%', duration: '15s', delay: '-9s', variant: 'drift' },
  { id: 'd6', size: 18, left: '71%', top: '29%', duration: '10s', delay: '-1s', variant: 'slide', mobileHidden: true },
  { id: 'd7', size: 96, left: '82%', top: '66%', duration: '19s', delay: '-7s', variant: 'float', mobileHidden: true },
  { id: 'd8', size: 28, left: '64%', top: '78%', duration: '13s', delay: '-5s', variant: 'drift' },
  { id: 'd9', size: 68, left: '11%', top: '74%', duration: '17s', delay: '-11s', variant: 'float', mobileHidden: true },
  { id: 'd10', size: 14, left: '42%', top: '18%', duration: '12s', delay: '-3s', variant: 'slide', mobileHidden: true },
  { id: 'd11', size: 26, left: '48%', top: '86%', duration: '16s', delay: '-8s', variant: 'drift', mobileHidden: true },
  { id: 'd12', size: 15, left: '92%', top: '52%', duration: '9.5s', delay: '-4.5s', variant: 'slide' },
];

const FALLING_DEWDROPS = [
  { id: 'f1', left: '16%', size: 8, duration: '13s', delay: '-2s' },
  { id: 'f2', left: '44%', size: 6, duration: '16s', delay: '-8s' },
  { id: 'f3', left: '74%', size: 9, duration: '14.5s', delay: '-5s' },
  { id: 'f4', left: '88%', size: 6, duration: '18s', delay: '-11s' },
];

export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="uv-liquid-backdrop fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#EFF4FC] dark:bg-[#05070C] transition-colors duration-300"
    >
      {/* Ambient shifting aurora nebula light pools (refracted through glass panes) */}
      <div className="uv-caustic-orb uv-caustic-orb-1" />
      <div className="uv-caustic-orb uv-caustic-orb-2" />
      <div className="uv-caustic-orb uv-caustic-orb-3" />
      <div className="uv-caustic-orb uv-caustic-orb-4" />

      {/* Top-of-viewport directional illumination */}
      <div
        className="absolute inset-0 opacity-65 dark:opacity-100"
        style={{
          background:
            'radial-gradient(95% 52% at 50% -8%, rgba(255,255,255,0.65) 0%, transparent 60%)',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            'radial-gradient(85% 44% at 50% -6%, rgba(59, 130, 246, 0.14) 0%, rgba(124, 58, 237, 0.08) 38%, transparent 72%), linear-gradient(180deg, rgba(8, 12, 22, 0.42) 0%, rgba(5, 7, 12, 0.78) 54%, rgba(4, 5, 10, 0.96) 100%)',
        }}
      />

      {/* Organic Floating Water Droplets (Liquid Glass spheres with specular & caustic rims) */}
      <div className="uv-droplets-layer absolute inset-0">
        {WATER_DROPLETS.map((drop) => (
          <span
            key={drop.id}
            className={`uv-water-droplet uv-droplet-${drop.variant} ${
              drop.mobileHidden ? 'hidden sm:block' : ''
            }`}
            style={{
              width: `${drop.size}px`,
              height: `${drop.size}px`,
              left: drop.left,
              top: drop.top,
              animationDuration: drop.duration,
              animationDelay: drop.delay,
            }}
          />
        ))}

        {/* Delicate descending dew droplets sliding down the glass plane */}
        {FALLING_DEWDROPS.map((dew) => (
          <span
            key={dew.id}
            className="uv-dewdrop"
            style={{
              left: dew.left,
              width: `${dew.size}px`,
              height: `${dew.size * 1.45}px`,
              animationDuration: dew.duration,
              animationDelay: dew.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}
