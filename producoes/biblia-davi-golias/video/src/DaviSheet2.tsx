/** Folha de design v2 — Davi e Golias (skill lowpoly-3d-art-director). */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill } from "remotion";
import { Character, crowdVariant, Emotion, Look } from "./lp/characters";
import { DAVI, DAVI_ARMOR, ElahWorld, ESCUDEIRO, G, GOLIAS, israelite, philistine, R, SAUL, Sheep, streamZ, RoyalTent } from "./lp/Elah";
import { Atmosphere, DioramaLights, IslandBase, islandHeight, PALETTES, Rock } from "./lp/lowpoly";

const P = PALETTES.dourado;
const GOLD = "#e8c27a";

const CamRig: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as any;
  camera.position.set(...pos);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  return null;
};

const Tile: React.FC<{ w: number; h: number; label: string; sub?: string; children: React.ReactNode; pos: [number, number, number]; look: [number, number, number]; fov?: number; extent?: number; az?: number; density?: number }> = ({ w, h, label, sub, children, pos, look, fov = 36, extent = 6, az = 35, density = 0.012 }) => (
  <div style={{ width: w, height: h, position: "relative", borderRadius: 18, overflow: "hidden", border: `2px solid ${GOLD}55` }}>
    <ThreeCanvas width={w} height={h} shadows="soft" gl={{ antialias: true }} camera={{ fov, near: 0.1, far: 300, position: pos }}>
      <CamRig pos={pos} look={look} fov={fov} />
      <Atmosphere color={P.bg} zenith={P.zenith} mid={P.mid} density={density} />
      <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} rimIntensity={0.9} elevationDeg={38} azimuthDeg={az} extent={extent} camDir={[pos[0] - look[0], pos[2] - look[2]]} />
      {children}
    </ThreeCanvas>
    <div style={{ position: "absolute", left: 18, bottom: 14, right: 18, fontFamily: "Inter, sans-serif", textShadow: "0 2px 6px #000c" }}>
      <div style={{ color: "#fff", fontWeight: 900, fontSize: 30, letterSpacing: 1 }}>{label}</div>
      {sub && <div style={{ color: GOLD, fontWeight: 700, fontSize: 20, marginTop: 2 }}>{sub}</div>}
    </div>
  </div>
);

/** Palquinho para personagens isolados. */
const PAD = { seed: 9, radius: 2.6, relief: 0.12 };
const pg = (x: number, z: number) => islandHeight(x, z, PAD);
const Pad: React.FC = () => (
  <>
    <IslandBase {...PAD} depth={1.4} />
    <Rock seed={3} size={0.2} position={[1.6, pg(1.6, 0.9), 0.9]} />
    <Rock seed={4} size={0.13} position={[-1.7, pg(-1.7, 0.6), 0.6]} />
  </>
);
const On: React.FC<{ look: Look; x?: number; z?: number; rot?: number; scale?: number; emotion?: Emotion; pose?: any; seed?: number }> = ({ look, x = 0, z = 0, rot = 0, scale = 1, emotion = "neutro", pose, seed = 1 }) => (
  <Character look={look} emotion={emotion} seed={seed} scale={scale} rotation={rot} pose={pose} position={[x, pg(x, z), z]} />
);

const FaceTile: React.FC<{ look: Look; emotion: Emotion; label: string; scale?: number }> = ({ look, emotion, label, scale = 1 }) => {
  const hy = 1.72 * scale;
  return (
    <Tile w={462} h={420} label={label} sub={emotion.toUpperCase()} pos={[0.25, hy + 0.05, 1.25 * scale]} look={[0, hy - 0.02, 0]} fov={32} extent={3}>
      <Pad />
      <On look={{ ...look, prop: "none", shield: undefined }} emotion={emotion} scale={scale} />
    </Tile>
  );
};

export const DaviSheet2: React.FC = () => {
  const sz = streamZ(2);
  return (
    <AbsoluteFill style={{ backgroundColor: "#1a120c", padding: 24, gap: 18, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, fontFamily: "Inter, sans-serif" }}>
        <div style={{ color: GOLD, fontWeight: 900, fontSize: 44 }}>BÍBLIA EM 3D</div>
        <div style={{ color: "#f3e6cf", fontWeight: 800, fontSize: 34 }}>Davi e Golias · folha de design v2</div>
      </div>
      {/* linha 1: o vale inteiro */}
      <div style={{ display: "flex", gap: 18 }}>
        <Tile w={1180} h={760} label="VALE DE ELÁ · DIORAMA" sub="Israel ao sul · riacho escavado · filisteus ao norte" pos={[25, 7.5, 23]} look={[0, -1.3, 0]} fov={34} extent={R + 3} density={0.006}>
          <ElahWorld />
        </Tile>
        <Tile w={674} h={760} label="TENDA REAL DE SAUL" sub="ponto focal · braseiros · estandarte" pos={[1.6, 5.6, 3.2]} look={[-4.2, 2.7, 9.0]} fov={34} extent={8} density={0.004}>
          <ElahWorld armies={false} />
        </Tile>
      </div>
      {/* linha 2: personagens */}
      <div style={{ display: "flex", gap: 18 }}>
        <Tile w={600} h={640} label="GOLIAS" sub="≈ 2,9 m · escamas de bronze · escudeiro à frente" pos={[0.4, 2.3, 7.4]} look={[0, 1.7, 0]} fov={34} extent={4}>
          <Pad />
          <On look={GOLIAS} scale={1.65} emotion="raiva" x={0.35} z={-0.4} rot={-0.25} seed={2} pose={{ shoulderR: [0.3, -0.12], elbowR: 0.5, shoulderL: [0.15, 0.2], elbowL: 0.4, headYaw: -0.15 }} />
          <On look={ESCUDEIRO} x={-0.85} z={0.7} rot={0.2} seed={5} pose={{ shoulderL: [0.5, 0.2], elbowL: 1.0 }} />
          <On look={israelite(2)} x={1.55} z={0.9} rot={-0.6} scale={1} emotion="medo" seed={8} />
        </Tile>
        <Tile w={600} h={640} label="DAVI" sub="jovem pastor · cajado · funda · bolsa" pos={[0.5, 1.5, 5.2]} look={[0, 0.95, 0]} fov={34} extent={4}>
          <Pad />
          <On look={DAVI} emotion="coragem" x={-0.2} rot={0.15} seed={1} pose={{ shoulderR: [0.2, -0.3], elbowR: 0.5, shoulderL: [0.2, 0.15], elbowL: 0.7, headTilt: -0.05 }} />
          <Sheep x={1.0} z={0.4} rot={-0.6} seed={2} />
          <Sheep x={1.4} z={-0.5} rot={0.9} seed={3} />
          <Sheep x={-1.3} z={-0.4} rot={2.2} seed={4} />
        </Tile>
        <Tile w={618} h={640} label="SAUL × DAVI COM A ARMADURA" sub="1 Sm 17:38-39 · grande demais" pos={[0.3, 1.6, 5.2]} look={[0, 1.05, 0]} fov={34} extent={4}>
          <Pad />
          <On look={SAUL} emotion="autoridade" x={-0.7} rot={0.35} seed={3} pose={{ shoulderR: [0.5, -0.15], elbowR: 0.9, headYaw: 0.2 }} />
          <On look={DAVI_ARMOR} emotion="surpresa" x={0.65} rot={-0.3} seed={1} pose={{ shoulderR: [0.1, -0.35], shoulderL: [0.1, 0.35], headTilt: 0.1 }} />
        </Tile>
      </div>
      {/* linha 3: exércitos + riacho */}
      <div style={{ display: "flex", gap: 18 }}>
        <Tile w={1180} h={560} label="ISRAELITAS × FILISTEUS" sub="lenço e túnica clara × elmo com crista, escamas e ocre · ninguém igual" pos={[0.3, 2.2, 7.8]} look={[0, 1.0, 0]} fov={34} extent={5}>
          <IslandBase seed={12} radius={4.6} relief={0.1} depth={1.4} />
          {Array.from({ length: 5 }, (_, i) => {
            const v = crowdVariant(i);
            const x = -3.1 + i * 0.6, z = 0.3 - (i % 2) * 0.6;
            return <Character key={`i${i}`} look={israelite(i)} pose={v.pose} seed={i + 100} scale={v.scale} rotation={0.5 + v.rotation} position={[x, islandHeight(x, z, { seed: 12, radius: 4.6, relief: 0.1 }), z]} emotion={i % 4 === 0 ? "medo" : "neutro"} />;
          })}
          {Array.from({ length: 5 }, (_, i) => {
            const v = crowdVariant(i + 40);
            const x = 0.7 + i * 0.6, z = 0.3 - (i % 2) * 0.6;
            return <Character key={`p${i}`} look={philistine(i)} pose={v.pose} seed={i + 200} scale={v.scale} rotation={-0.5 + v.rotation} position={[x, islandHeight(x, z, { seed: 12, radius: 4.6, relief: 0.1 }), z]} emotion={i % 3 === 0 ? "raiva" : "neutro"} />;
          })}
        </Tile>
        <Tile w={674} h={560} label="O RIACHO" sub="as 5 pedras lisas · água esculpida" pos={[4.2, 1.9, sz + 4.6]} look={[1.5, 0.45, sz + 1.0]} fov={34} extent={5} density={0.004}>
          <ElahWorld armies={false} camps={false} />
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={G(1.75 + i * 0.2, sz + 0.82 + (i % 2) * 0.1, -0.01)} scale={[0.09, 0.05, 0.07]} castShadow>
              <sphereGeometry args={[1, 7, 5]} />
              <meshStandardMaterial flatShading color={["#c9c2b4", "#b8b0a0", "#d4cdbd", "#bdb5a5", "#c4bcab"][i]} roughness={0.4} metalness={0} />
            </mesh>
          ))}
          <group position={G(1.1, sz + 1.6)}><Character look={DAVI} emotion="neutro" seed={1} rotation={2.6} pose={{ shoulderR: [1.1, -0.1], elbowR: 0.3, hipL: 0.6, kneeL: 1.0, hipR: 0.2, kneeR: 0.5, lean: 0.35 }} /></group>
        </Tile>
      </div>
      {/* linha 4: rostos */}
      <div style={{ display: "flex", gap: 18 }}>
        <FaceTile look={DAVI} emotion="coragem" label="DAVI" />
        <FaceTile look={GOLIAS} emotion="raiva" label="GOLIAS" />
        <FaceTile look={SAUL} emotion="medo" label="SAUL" />
        <FaceTile look={israelite(1)} emotion="medo" label="SOLDADO" />
      </div>
    </AbsoluteFill>
  );
};

export { RoyalTent };
