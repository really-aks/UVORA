import {
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useRef,
} from 'react';

interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  spotColor?: string;
  lit?: boolean;
  interactive?: boolean;
}

/**
 * Pointer-tracking Luminous Specular Glass Card
 * Updates CSS custom properties (--mx, --my) directly on the DOM node with
 * zero React re-renders for smooth 60fps directional corner/edge lighting.
 */
export function SpotlightCard({
  children,
  spotColor,
  lit = true,
  interactive = false,
  className = '',
  style,
  onMouseMove,
  ...props
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      const node = cardRef.current;
      if (node) {
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`);
        node.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`);
      }
      onMouseMove?.(event);
    },
    [onMouseMove]
  );

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      style={
        spotColor
          ? ({ ...style, '--spot-color': spotColor } as React.CSSProperties)
          : style
      }
      className={`rounded-[16px] surface-flat ${lit ? 'uv-specular-top' : ''} glass-spotlight ${
        interactive ? 'transition-[border-color,transform] duration-200 hover:-translate-y-[1px] hover:border-[#0F172A]/20 dark:hover:border-white/20' : ''
      } ${className}`}
      {...props}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
