/**
 * Teste de personagens (SKILL.md §4): 3 protagonistas + grupo anti-clone num diorama.
 * Frame 0 = plano geral · frame 1 = close nos rostos (nariz, sobrancelhas por emoção, olhos).
 *   <Composition id="CharacterTest" component={CharacterTest} durationInFrames={2} fps={30} width={1080} height={1920} />
 */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Character, crowdVariant, Look, shade } from "./characters";
import { Atmosphere, DioramaLights, IslandBase, islandHeight, PALETTES, Rock } from "./lowpoly";

const P = PALETTES.porDoSol;
const ISLAND = { seed: 8, radius: 5.5, relief: 0.25 };
const gy = (x: number, z: number) => islandHeight(x, z, ISLAND);

const PASTOR: Look = { skin: "#c98f62", tunic: "#d9c7a2", tunicDark: "#b8a37c", belt: "#6b4a30", hair: "#3a2416", hairStyle: "cacheado", beard: "none", prop: "funda" };
const GUERREIRO: Look = {
  skin: "#b07a52", tunic: "#5a4a3a", tunicDark: "#4a3c30", belt: "#3a2a1e", hair: "#1e140e", hairStyle: "curto", beard: "cheia",
  headwear: "elmo", headwearColor: "#b08d4a", armor: "#a8843e", shield: "#9a7a3a", prop: "lanca", build: 1.25, height: 1.05,
};
const REI: Look = {
  skin: "#c48a5e", tunic: "#6a3a6a", tunicDark: "#552c55", belt: "#c9a24a", hair: "#4a3020", hairStyle: "longo", beard: "longa",
  headwear: "coroa", headwearColor: "#d8b04a", cloak: "#7a2e3a", cloakTrim: "#d8b04a", prop: "espada", build: 1.08,
};
const SOLDADO = (i: number): Look => ({
  skin: shade("#b98258", i, 0.1), tunic: shade("#8a7458", i), tunicDark: shade("#6e5c46", i), belt: "#4a3424",
  hair: "#241812", beard: i % 2 ? "curta" : "cheia", headwear: "lenco", headwearColor: shade("#cdbb98", i), prop: "lanca",
});

const CamRig: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as any;
  camera.position.set(...pos);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  return null;
};

export const CharacterTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const close = frame >= 1;
  const cam: [number, number, number] = close ? [0.35, 2.05, 3.6] : [0.2, 2.1, 8.4];
  const look: [number, number, number] = close ? [0.15, 1.72, 0.9] : [0.1, 1.15, -0.3];
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true }} camera={{ fov: 36, near: 0.1, far: 200, position: cam }}>
        <CamRig pos={cam} look={look} fov={close ? 34 : 36} />
        <Atmosphere color={P.bg} zenith={P.zenith} mid={P.mid} density={0.012} />
        <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} rimIntensity={1} elevationDeg={40} azimuthDeg={35} extent={7} />
        <IslandBase {...ISLAND} depth={2.2} />
        {/* grupo anti-clone atrás */}
        {Array.from({ length: 7 }, (_, i) => {
          const v = crowdVariant(i);
          const x = -2.6 + i * 0.85 + ((i * 37) % 7) * 0.04, z = -1.9 - (i % 2) * 0.55;
          return <Character key={i} look={SOLDADO(i)} pose={v.pose} emotion={i % 3 ? "neutro" : "medo"} seed={20 + i} scale={v.scale * 0.95} rotation={v.rotation} position={[x, gy(x, z), z]} />;
        })}
        {/* protagonistas */}
        <Character look={REI} emotion="autoridade" seed={3} position={[-0.95, gy(-0.95, 0.3), 0.3]} rotation={0.25}
          pose={{ shoulderR: [0.55, -0.15], elbowR: 0.9, shoulderL: [0.1, 0.18], elbowL: 0.3, headYaw: 0.15, propTilt: 0.2 }} />
        <Character look={PASTOR} emotion="coragem" seed={1} position={[0.15, gy(0.15, 0.9), 0.9]} rotation={-0.05}
          pose={{ shoulderR: [0.2, -0.35], elbowR: 0.5, shoulderL: [0.35, 0.15], elbowL: 1.0, hipL: 0.18, kneeL: 0.12, hipR: -0.12, headTilt: -0.08 }} />
        <Character look={GUERREIRO} emotion="raiva" seed={2} scale={1.3} position={[1.2, gy(1.2, -0.3), -0.3]} rotation={-0.4}
          pose={{ shoulderR: [0.35, -0.12], elbowR: 0.6, shoulderL: [0.6, 0.25], elbowL: 1.1, headYaw: -0.2, propTilt: -0.1, hipL: 0.1, hipR: -0.05 }} />
        <Rock seed={4} size={0.35} position={[2.6, gy(2.6, 1.6), 1.6]} />
        <Rock seed={5} size={0.22} position={[-2.5, gy(-2.5, 1.4), 1.4]} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
