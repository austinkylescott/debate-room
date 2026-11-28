import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "./Backdrop";
import { BODY, DISPLAY, LIGHT, SHAPES } from "./brand";
import { USE_CASES } from "./scenes";

const ON_PRIMARY = "#1a0f08";

/** The breathing amoeba that holds the Prompt in the app, holding the name here. */
const Amoeba: React.FC<{ width: number; height: number; children: React.ReactNode; grow: number }> = ({
  width,
  height,
  children,
  grow,
}) => {
  const frame = useCurrentFrame();
  const breathe = 1 + Math.sin(frame / 18) * 0.012;
  return (
    <div style={{ position: "relative", width, height, transform: `scale(${grow * breathe})` }}>
      <svg
        viewBox="-50 -50 100 100"
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        <path d={SHAPES.amoeba} fill={LIGHT.primary} />
      </svg>
      <div style={{ position: "absolute", inset: "18% 16% 22%", display: "grid", placeItems: "center", textAlign: "center" }}>
        {children}
      </div>
    </div>
  );
};

const fadeOut = (frame: number, frames: number) =>
  interpolate(frame, [frames - 10, frames], [1, 0], { extrapolateLeft: "clamp" });

export const Intro: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const grow = spring({ frame, fps, config: { damping: 12 } });
  const tag = interpolate(frame, [26, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: LIGHT.ground, opacity: fadeOut(frame, frames) }}>
      <Backdrop palette={LIGHT} />
      <AbsoluteFill style={{ display: "grid", placeItems: "center", alignContent: "center", gap: 40 }}>
        <Amoeba width={1180} height={560} grow={grow}>
          <div style={{ font: `400 132px/1 ${DISPLAY}`, color: ON_PRIMARY, whiteSpace: "nowrap" }}>Debate Room</div>
        </Amoeba>
        <div
          style={{
            font: `500 46px ${BODY}`,
            color: LIGHT.ink,
            opacity: tag,
            transform: `translateY(${(1 - tag) * 20}px)`,
            textAlign: "center",
          }}
        >
          Stage your own discussion night, with friends anywhere.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const FORMATS = [
  { name: "Spectrum", body: "Take a position on a five-notch scale, revealed all at once." },
  { name: "Middle Ground", body: "Pick a Side, then decide whether to step into the middle." },
  { name: "Surrounded", body: "One Center defends the Prompt against a room of Challengers." },
];

export const Formats: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: LIGHT.ground, opacity: fadeOut(frame, frames) }}>
      <Backdrop palette={LIGHT} />
      <div style={{ position: "absolute", left: 160, top: 140, right: 160 }}>
        <div style={{ font: `600 28px ${BODY}`, letterSpacing: "0.14em", textTransform: "uppercase", color: LIGHT.primaryText }}>
          Three ways to play
        </div>
        <div style={{ font: `400 84px/1.05 ${DISPLAY}`, color: LIGHT.ink, marginTop: 14 }}>
          Every Round is one of three Formats
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 40, marginTop: 70 }}>
          {FORMATS.map((f, i) => {
            const shown = spring({ frame: frame - 14 - i * 12, fps, config: { damping: 15 } });
            return (
              <div
                key={f.name}
                style={{
                  background: LIGHT.surface,
                  borderRadius: "36px 10px 36px 10px",
                  boxShadow: `0 8px 0 #dcc9a6, 0 0 0 3px ${LIGHT.ink}`,
                  padding: "42px 40px",
                  opacity: shown,
                  transform: `translateY(${(1 - shown) * 40}px)`,
                }}
              >
                <div style={{ font: `400 52px ${DISPLAY}`, color: LIGHT.ink }}>{f.name}</div>
                <div style={{ font: `500 32px/1.35 ${BODY}`, color: LIGHT.muted, marginTop: 16 }}>{f.body}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const CASE_SHAPES: (keyof typeof SHAPES)[] = ["sparkle", "leaf", "kidney", "diamond"];
const CASE_FILLS = [LIGHT.mustard, LIGHT.teal, LIGHT.pink, LIGHT.sky];

export const UseCases: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: LIGHT.ground, opacity: fadeOut(frame, frames) }}>
      <Backdrop palette={LIGHT} />
      <div style={{ position: "absolute", left: 160, top: 110, right: 160 }}>
        <div style={{ font: `600 28px ${BODY}`, letterSpacing: "0.14em", textTransform: "uppercase", color: LIGHT.primaryText }}>
          Use cases
        </div>
        <div style={{ font: `400 84px/1.05 ${DISPLAY}`, color: LIGHT.ink, marginTop: 14 }}>
          For any group with opinions
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 36, marginTop: 60 }}>
          {USE_CASES.map((u, i) => {
            const shown = spring({ frame: frame - 16 - i * 14, fps, config: { damping: 15 } });
            return (
              <div
                key={u.title}
                style={{
                  display: "grid",
                  gridTemplateColumns: "96px 1fr",
                  gap: 30,
                  alignItems: "center",
                  background: LIGHT.surface,
                  borderRadius: i % 2 ? "10px 36px 10px 36px" : "36px 10px 36px 10px",
                  boxShadow: `0 8px 0 #dcc9a6, 0 0 0 3px ${LIGHT.ink}`,
                  padding: "34px 38px",
                  opacity: shown,
                  transform: `translateY(${(1 - shown) * 40}px)`,
                }}
              >
                <svg viewBox="-55 -55 110 110" width={96} height={96}>
                  <path d={SHAPES[CASE_SHAPES[i]]} fill={CASE_FILLS[i]} stroke={LIGHT.ink} strokeWidth={3} />
                </svg>
                <div>
                  <div style={{ font: `700 40px/1.15 ${BODY}`, color: LIGHT.ink }}>{u.title}</div>
                  <div style={{ font: `500 30px/1.35 ${BODY}`, color: LIGHT.muted, marginTop: 8 }}>{u.body}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Outro: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const grow = spring({ frame, fps, config: { damping: 12 } });
  const line = interpolate(frame, [20, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: LIGHT.ground, opacity: interpolate(frame, [frames - 20, frames], [1, 0], { extrapolateLeft: "clamp" }) }}>
      <Backdrop palette={LIGHT} />
      <AbsoluteFill style={{ display: "grid", placeItems: "center", alignContent: "center", gap: 44 }}>
        <Amoeba width={1040} height={460} grow={grow}>
          <div style={{ font: `400 112px/1 ${DISPLAY}`, color: ON_PRIMARY, whiteSpace: "nowrap" }}>Debate Room</div>
        </Amoeba>
        <div style={{ font: `600 52px ${BODY}`, color: LIGHT.ink, opacity: line, textAlign: "center" }}>
          Create a Room. Share the link. Let the debate begin.
        </div>
        <div style={{ display: "flex", gap: 20, opacity: line }}>
          {["Spectrum", "Middle Ground", "Surrounded"].map((name) => (
            <div
              key={name}
              style={{
                font: `600 30px ${BODY}`,
                color: LIGHT.ink,
                background: LIGHT.raised,
                borderRadius: 999,
                padding: "12px 30px",
              }}
            >
              {name}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
