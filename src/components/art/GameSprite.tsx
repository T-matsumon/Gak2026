import { useEffect, useState, type ReactNode } from 'react';

const pngAvailabilityCache = new Map<string, boolean>();

function resolveAssetUrl(assetKey: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/${assetKey}.png`;
}

type GameSpriteProps = {
  assetKey: string;
  alt: string;
  className?: string;
  fallback: ReactNode;
};

/**
 * Checks if public/assets/<assetKey>.png exists; if so renders the PNG,
 * otherwise seamlessly displays the custom SVG fallback with zero flicker.
 */
export function GameSprite({ assetKey, alt, className = 'w-16 h-16', fallback }: GameSpriteProps) {
  const [hasPng, setHasPng] = useState<boolean>(() => pngAvailabilityCache.get(assetKey) === true);

  useEffect(() => {
    const cached = pngAvailabilityCache.get(assetKey);
    if (cached !== undefined) {
      setHasPng(cached);
      return;
    }
    let active = true;
    const url = resolveAssetUrl(assetKey);
    const img = new Image();
    img.onload = () => {
      // Guard against Vite SPA fallback returning HTML instead of an image
      const valid = img.naturalWidth > 0 && img.naturalHeight > 0;
      pngAvailabilityCache.set(assetKey, valid);
      if (active) setHasPng(valid);
    };
    img.onerror = () => {
      pngAvailabilityCache.set(assetKey, false);
      if (active) setHasPng(false);
    };
    img.src = url;
    return () => {
      active = false;
    };
  }, [assetKey]);

  if (hasPng) {
    return (
      <img
        src={resolveAssetUrl(assetKey)}
        alt={alt}
        className={`object-contain select-none ${className}`}
        draggable={false}
      />
    );
  }
  return <div className={`flex items-center justify-center ${className}`}>{fallback}</div>;
}
