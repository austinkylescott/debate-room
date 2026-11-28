import { Composition } from "remotion";
import { DebateRoomDemo, TOTAL_FRAMES } from "./DebateRoomDemo";

export const RemotionRoot = () => (
  <Composition
    id="DebateRoomDemo"
    component={DebateRoomDemo}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1920}
    height={1080}
  />
);
