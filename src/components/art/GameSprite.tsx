import { useEffect, useMemo, useState, type ReactNode } from 'react';

const pngAvailabilityCache = new Map<string, boolean>();

function resolveBase(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function buildCandidateUrls(
  assetKey: string,
  enemyId?: string,
  variant?: 'normal' | 'enraged',
): string[] {
  const base = resolveBase();
  const urls: string[] = [];
  if (enemyId) {
    if (variant === 'enraged') {
      urls.push(`${base}assets/enemies/${enemyId}_enraged.png`);
    }
    urls.push(`${base}assets/enemies/${enemyId}.png`);
  }
  urls.push(`${base}assets/${assetKey}.png`);
  return urls;
}

type GameSpriteProps = {
  assetKey: string;
  alt: string;
  className?: string;
  enemyId?: string;
  variant?: 'normal' | 'enraged';
  fallback: ReactNode;
};

/**
 * Checks PNG override candidates in priority order:
 * 1. public/assets/enemies/{enemyId}_enraged.png (when variant === 'enraged')
 * 2. public/assets/enemies/{enemyId}.png
 * 3. public/assets/{assetKey}.png
 * Falls back seamlessly to the pixel-art SVG sprite when no PNG exists.
 */
export function GameSprite({
  assetKey,
  alt,
  className = 'w-16 h-16',
  enemyId,
  variant,
  fallback,
}: GameSpriteProps) {
  const candidates = useMemo(
    () => buildCandidateUrls(assetKey, enemyId, variant),
    [assetKey, enemyId, variant],
  );
  const candidatesKey = candidates.join('|');

  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    for (const url of candidates) {
      if (pngAvailabilityCache.get(url) === true) return url;
    }
    return null;
  });

  useEffect(() => {
    let active = true;
    const probe = (idx: number) => {
      if (!active) return;
      if (idx >= candidates.length) {
        setResolvedUrl(null);
        return;
      }
      const url = candidates[idx];
      const cached = pngAvailabilityCache.get(url);
      if (cached === true) {
        setResolvedUrl(url);
        return;
      }
      if (cached === false) {
        probe(idx + 1);
        return;
      }
      const img = new Image();
      img.onload = () => {
        // Guard against Vite SPA fallback returning HTML instead of an image
        const valid = img.naturalWidth > 0 && img.naturalHeight > 0;
        pngAvailabilityCache.set(url, valid);
        if (!active) return;
        if (valid) {
          setResolvedUrl(url);
        } else {
          probe(idx + 1);
        }
      };
      img.onerror = () => {
        pngAvailabilityCache.set(url, false);
        if (active) probe(idx + 1);
      };
      img.src = url;
    };
    probe(0);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey]);

  if (resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={alt}
        className={`object-contain select-none ${className}`}
        style={{ imageRendering: 'pixelated' }}
        draggable={false}
      />
    );
  }
  return <div className={`flex items-center justify-center ${className}`}>{fallback}</div>;
}
