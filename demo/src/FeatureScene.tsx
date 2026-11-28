import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import shots from "../public/shots/shots.json";
import { Backdrop } from "./Backdrop";
import { BODY, DARK, DISPLAY, LIGHT } from "./brand";
import type { FeatureSceneData } from "./scenes";

type Box = { x: number; y: number; width: number; height: number };
const MANIFEST = shots as Record<string, { file: string; boxes: Record<string, Box> }>;

// The phone shows the real 390x844 screen at 900px tall.
const SCREEN = { width: 416, height: 900 };
const SCALE = SCREEN.height / 844;
const BEZEL = 14;
const PHONE_LEFT = 230;
const PHONE_TOP = (1080 - SCREEN.height - BEZEL * 2) / 2;

/** When each callout appears: spread over the scene, after the phone has arrived. */
function cueFrames(count: number, frames: number) {
  const first = 28;
  const step = Math.max(32, Math.floor((frames - first - 50) / Math.max(count, 1)));
  return Array.from({ length: count }, (_, i) => first + i * step);
}

export const FeatureScene: React.FC<{ data: FeatureSceneData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = data.dark ? DARK : LIGHT;
  const shot = MANIFEST[data.shot];
  const cues = cueFrames(data.callouts.length, data.frames);

  const arrive = spring({ frame, fps, config: { damping: 18, mass: 0.8 } });
  const leave = interpolate(frame, [data.frames - 10, data.frames], [1, 0], { extrapolateLeft: "clamp" });
  const zoom = interpolate(frame, [0, data.frames], [1, 1.025]);

  return (
    <AbsoluteFill style={{ background: palette.ground, opacity: leave }}>
      <Backdrop palette={palette} opacity={0.9} />

      {/* The phone, with the real screen and the numbered rings */}
      <div
        style={{
          position: "absolute",
          left: PHONE_LEFT,
          top: PHONE_TOP,
          padding: BEZEL,
          borderRadius: 64,
          background: palette === DARK ? "#0b161b" : LIGHT.ink,
          boxShadow: `0 18px 0 ${palette === DARK ? "#060d10" : "#c9b48f"}`,
          transform: `translateX(${(1 - arrive) * -80}px) scale(${zoom})`,
          transformOrigin: "50% 50%",
          opacity: arrive,
        }}
      >
        <div style={{ position: "relative", width: SCREEN.width, height: SCREEN.height }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 50, overflow: "hidden" }}>
            <Img src={staticFile(shot.file)} style={{ width: SCREEN.width, height: SCREEN.height, display: "block" }} />
          </div>
          {data.callouts.map((c, i) => {
            const raw = shot.boxes[c.target];
            if (!raw) return null;
            // Kept inside the screen's edges, so a ring and its badge never fall off the phone.
            const inset = 14;
            const top = Math.max(raw.y * SCALE, inset);
            const bottom = Math.min((raw.y + raw.height) * SCALE, SCREEN.height - inset);
            const left = Math.max(raw.x * SCALE, inset);
            const right = Math.min((raw.x + raw.width) * SCALE, SCREEN.width - inset);
            const box = { x: left / SCALE, y: top / SCALE, width: (right - left) / SCALE, height: (bottom - top) / SCALE };
            const t = frame - cues[i];
            const shown = spring({ frame: t, fps, config: { damping: 14 } });
            const active = i === cues.filter((cue) => frame >= cue).length - 1;
            const pulse = active ? 1 + Math.sin(frame / 6) * 0.015 : 1;
            const pad = 6;
            return (
              <div
                key={c.target}
                style={{
                  position: "absolute",
                  zIndex: 1,
                  left: box.x * SCALE - pad,
                  top: box.y * SCALE - pad,
                  width: box.width * SCALE + pad * 2,
                  height: box.height * SCALE + pad * 2,
                  borderRadius: 16,
                  border: `5px solid ${palette.mustard}`,
                  boxShadow: active ? `0 0 0 6px ${palette.mustard}55` : "none",
                  opacity: t < 0 ? 0 : shown,
                  transform: `scale(${(0.9 + shown * 0.1) * pulse})`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: -18,
                    top: -18,
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    background: palette.ink,
                    color: palette.ground,
                    font: `700 22px ${BODY}`,
                    display: "grid",
                    placeItems: "center",
                    border: `3px solid ${palette.mustard}`,
                  }}
                >
                  {i + 1}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* The story: what the screen is for, and each numbered feature */}
      <div style={{ position: "absolute", left: 800, top: 150, width: 960 }}>
        <div
          style={{
            font: `600 28px ${BODY}`,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: palette.primaryText,
            opacity: interpolate(frame, [4, 18], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {data.kicker}
        </div>
        <div
          style={{
            font: `400 78px/1.05 ${DISPLAY}`,
            color: palette.ink,
            marginTop: 14,
            opacity: interpolate(frame, [8, 22], [0, 1], { extrapolateRight: "clamp" }),
            transform: `translateY(${interpolate(frame, [8, 22], [16, 0], { extrapolateRight: "clamp" })}px)`,
          }}
        >
          {data.title}
        </div>
        <div style={{ marginTop: 48, display: "grid", gap: 30 }}>
          {data.callouts.map((c, i) => {
            const t = frame - cues[i];
            const shown = interpolate(t, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const active = i === cues.filter((cue) => frame >= cue).length - 1;
            return (
              <div
                key={c.target}
                style={{
                  display: "grid",
                  gridTemplateColumns: "56px 1fr",
                  gap: 22,
                  alignItems: "start",
                  opacity: shown * (active ? 1 : 0.62),
                  transform: `translateX(${(1 - shown) * 30}px)`,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    background: active ? palette.mustard : palette.raised,
                    color: active ? "#1a0f08" : palette.ink,
                    font: `700 28px ${BODY}`,
                    display: "grid",
                    placeItems: "center",
                    border: `3px solid ${palette.ink}`,
                  }}
                >
                  {i + 1}
                </div>
                <div>
                  <div style={{ font: `700 38px/1.15 ${BODY}`, color: palette.ink }}>{c.title}</div>
                  <div style={{ font: `500 30px/1.35 ${BODY}`, color: palette.muted, marginTop: 6 }}>{c.body}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
