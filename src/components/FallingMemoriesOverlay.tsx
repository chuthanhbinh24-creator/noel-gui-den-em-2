import React, { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { FALLING_PHOTOS } from '../media/christmasMedia';
import { PhotoRainConfig } from '../types/christmas';

interface FallingMemoriesOverlayProps {
  active: boolean;
  photoConfig: PhotoRainConfig;
}

export const FallingMemoriesOverlay: React.FC<FallingMemoriesOverlayProps> = React.memo(({
  active,
  photoConfig,
}) => {
  const [failedMap, setFailedMap] = useState<Record<string, boolean>>({});
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!active) return null;

  const maxCardW = Math.max(160, viewport.w * 0.48);
  const maxCardH = Math.max(200, viewport.h * 0.62);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {FALLING_PHOTOS.map((item) => {
        const rawW = photoConfig.sizePx * item.scaleFactor;
        const rawH = rawW * item.aspectRatio;
        const fitScale = Math.min(1, maxCardW / rawW, maxCardH / rawH);
        const widthPx = Math.round(rawW * fitScale);
        const heightPx = Math.round(rawH * fitScale);
        const radiusPx = Math.min(
          Math.max(0, Math.round(photoConfig.radiusPx)),
          Math.round(Math.min(widthPx, heightPx) * 0.35),
        );
        const hasError = Boolean(failedMap[item.id]);

        const edgePad = Math.max(18, Math.round(Math.abs(item.swayPx) + 14));
        const desiredLeft = Math.round((viewport.w * item.leftPercent) / 100 - widthPx / 2);
        const maxLeft = Math.max(edgePad, viewport.w - widthPx - edgePad);
        const clampedLeft = Math.min(maxLeft, Math.max(edgePad, desiredLeft));

        const styleVars = {
          left: `${clampedLeft}px`,
          top: '0px',
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          borderRadius: `${radiusPx}px`,
          animationName: 'memory-fall',
          animationDuration: `${item.durationSec}s`,
          animationDelay: `${item.delaySec}s`,
          animationTimingFunction: 'linear',
          animationIterationCount: 1,
          animationFillMode: 'both',
          '--sway-px': `${item.swayPx}px`,
          '--rot-start': `${item.rotateStartDeg}deg`,
          '--rot-end': `${item.rotateEndDeg}deg`,
        } as React.CSSProperties;

        return (
          <div
            key={item.id}
            style={styleVars}
            className="falling-memory-card absolute overflow-hidden border border-amber-200/35 bg-[#0b1328] shadow-[0_14px_34px_rgba(0,0,0,0.55)]"
          >
            {!hasError ? (
              <img
                src={item.src}
                alt={item.alt}
                decoding="async"
                onError={() =>
                  setFailedMap((prev) => ({ ...prev, [item.id]: true }))
                }
                style={{
                  borderRadius: `${Math.max(0, radiusPx - 1)}px`,
                  objectPosition: item.objectPosition,
                }}
                className="block h-full w-full object-contain"
              />
            ) : (
              <div
                style={{
                  borderRadius: `${Math.max(0, radiusPx - 1)}px`,
                }}
                className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#162344] to-[#080d1d] p-3 text-center"
              >
                <Snowflake className="h-6 w-6 text-amber-300" />
                <span className="text-[11px] text-amber-100/90 leading-snug">
                  {item.alt}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});
