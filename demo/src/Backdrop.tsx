import { AbsoluteFill, useCurrentFrame } from "remotion";
import { type Palette, SHAPES } from "./brand";

interface Drift {
  shape: keyof typeof SHAPES;
  x: number;
  y: number;
  size: number;
  rotate: number;
  fill: keyof Palette;
  period: number;
}

const DRIFTS: Drift[] = [
  { shape: "boomerang", x: 1760, y: 930, size: 260, rotate: -14, fill: "mustard", period: 240 },
  { shape: "kidney", x: 1820, y: 150, size: 200, rotate: 30, fill: "pink", period: 300 },
  { shape: "sparkle", x: 80, y: 560, size: 60, rotate: 0, fill: "ink", period: 200 },
  { shape: "leaf", x: 90, y: 960, size: 110, rotate: -30, fill: "teal", period: 260 },
  { shape: "diamond", x: 1500, y: 70, size: 50, rotate: 18, fill: "sky", period: 220 },
];

/** The app's drifting back layer: small Atomic shapes moving a few pixels, slowly. */
export const Backdrop: React.FC<{ palette: Palette; opacity?: number }> = ({ palette, opacity = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        {DRIFTS.map((d, i) => {
          const t = (frame / d.period) * Math.PI * 2;
          const dx = Math.sin(t + i) * 10;
          const dy = Math.cos(t * 0.8 + i) * 8;
          const turn = d.rotate + Math.sin(t) * 6;
          return (
            <path
              key={i}
              d={SHAPES[d.shape]}
              fill={palette[d.fill]}
              transform={`translate(${d.x + dx} ${d.y + dy}) rotate(${turn}) scale(${d.size / 100})`}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
