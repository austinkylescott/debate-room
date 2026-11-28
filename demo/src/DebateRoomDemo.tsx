import { AbsoluteFill, Series } from "remotion";
import { Formats, Intro, Outro, UseCases } from "./Cards";
import { FeatureScene } from "./FeatureScene";
import { useBrandFonts } from "./fonts";
import { FEATURES } from "./scenes";

const INTRO = 120;
const FORMATS = 170;
const USE_CASES = 240;
const OUTRO = 150;

// The Formats overview goes just before the first Format's own scenes.
const firstFormat = FEATURES.findIndex((f) => f.kicker.startsWith("Format"));
const before = FEATURES.slice(0, firstFormat);
const after = FEATURES.slice(firstFormat);

export const TOTAL_FRAMES = INTRO + FORMATS + USE_CASES + OUTRO + FEATURES.reduce((sum, f) => sum + f.frames, 0);

export const DebateRoomDemo: React.FC = () => {
  useBrandFonts();
  return (
    <AbsoluteFill style={{ background: "#f5e8cf" }}>
      <Series>
        <Series.Sequence durationInFrames={INTRO}>
          <Intro frames={INTRO} />
        </Series.Sequence>
        {before.map((f) => (
          <Series.Sequence key={f.shot} durationInFrames={f.frames}>
            <FeatureScene data={f} />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={FORMATS}>
          <Formats frames={FORMATS} />
        </Series.Sequence>
        {after.map((f) => (
          <Series.Sequence key={f.shot} durationInFrames={f.frames}>
            <FeatureScene data={f} />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={USE_CASES}>
          <UseCases frames={USE_CASES} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={OUTRO}>
          <Outro frames={OUTRO} />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
