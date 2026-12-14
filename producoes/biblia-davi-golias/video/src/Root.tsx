import { DaviSheet2 } from "./DaviSheet2";
import { CharacterTest } from "./lowpoly-test/CharacterTest";
import { DioramaTest } from "./lowpoly-test/DioramaTest";
import { DaviSheet } from "./DaviSheet";
import { Composition } from "remotion";
import { MainSequence } from "./MainSequence";
import { Thumbnail } from "./Thumbnail";
import { DURATION } from "./utils/timing";

// Troque o id. A duração vem de utils/timing.ts (SECONDS × 30); scenes.ts valida a soma.
// Capa e thumbnail são Composições (não <Still>) para poder escolher o quadro com --frame=<N>.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="DaviSheet2" component={DaviSheet2} durationInFrames={1} fps={30} width={1920} height={2580} />
      <Composition id="CharacterTest" component={CharacterTest} durationInFrames={2} fps={30} width={1080} height={1920} />
      <Composition id="LowpolyTest" component={DioramaTest} durationInFrames={150} fps={30} width={1080} height={1920} />
      <Composition id="DaviSheet" component={DaviSheet} durationInFrames={1} fps={30} width={1920} height={1680} />
      <Composition id="ProblemResolveVideo" component={MainSequence} durationInFrames={DURATION} fps={30} width={1080} height={1920} />
      <Composition id="CapaVertical" component={Thumbnail} durationInFrames={DURATION} fps={30} width={1080} height={1920} defaultProps={{ layout: "vertical" as const }} />
      <Composition id="ThumbYouTube" component={Thumbnail} durationInFrames={DURATION} fps={30} width={1280} height={720} defaultProps={{ layout: "horizontal" as const }} />
    </>
  );
};
