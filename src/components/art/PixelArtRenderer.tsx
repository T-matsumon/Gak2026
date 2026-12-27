export type PixelSpriteData = {
  width: number;
  height: number;
  palette: Record<string, string>;
  rows: readonly string[];
  shadowRx?: number;
  shadowRy?: number;
};

type RectRun = { x: number; y: number; w: number; fill: string };

const rectCache = new WeakMap<PixelSpriteData, RectRun[]>();

function compileRectRuns(sprite: PixelSpriteData): RectRun[] {
  const cached = rectCache.get(sprite);
  if (cached) return cached;

  const runs: RectRun[] = [];
  for (let y = 0; y < sprite.rows.length; y++) {
    const row = sprite.rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = ch === '.' || ch === ' ' ? '' : sprite.palette[ch] ?? '';
      if (!fill) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end += 1;
      }
      runs.push({ x, y, w: end - x, fill });
      x = end;
    }
  }
  rectCache.set(sprite, runs);
  return runs;
}

export function PixelArtSvg({
  sprite,
  label,
  className = 'w-20 h-20',
  phase2 = false,
  showShadow = true,
  filterId,
}: {
  sprite: PixelSpriteData;
  label: string;
  className?: string;
  phase2?: boolean;
  showShadow?: boolean;
  filterId?: string;
}) {
  const runs = compileRectRuns(sprite);
  const padX = 2;
  const padTop = 2;
  const padBottom = 3;
  const vbW = sprite.width + padX * 2;
  const vbH = sprite.height + padTop + padBottom;
  const cx = vbW / 2;
  const shadowCy = sprite.height + padTop + 0.5;
  const shadowRx = sprite.shadowRx ?? sprite.width * 0.36;
  const shadowRy = sprite.shadowRy ?? Math.max(1.2, sprite.height * 0.08);

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className={className}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ overflow: 'visible' }}
    >
      {phase2 ? (
        <ellipse
          cx={cx}
          cy={padTop + sprite.height * 0.52}
          rx={sprite.width * 0.54}
          ry={sprite.height * 0.5}
          fill="#ef4444"
          opacity="0.28"
        />
      ) : null}
      {showShadow ? (
        <ellipse
          cx={cx}
          cy={shadowCy}
          rx={shadowRx}
          ry={shadowRy}
          fill="rgba(15,23,42,0.26)"
        />
      ) : null}
      <g
        transform={`translate(${padX}, ${padTop})`}
        filter={filterId ? `url(#${filterId})` : undefined}
      >
        {runs.map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={1.04} fill={r.fill} />
        ))}
      </g>
    </svg>
  );
}
