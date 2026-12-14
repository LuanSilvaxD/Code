import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ARMOR_SAUL, DAVI, Figure, GOLIAS, SAUL, israelite, philistine } from "./components/Biblical";
import { usePose } from "./components/CameraController";
import { PostFx3D } from "./components/PostFx3D";
import { Banner, Dust, DustBurst, GodRays, Rock, Sheep, Shockwave, SkyDome, StoneShot, Stream, Tent, Terebinth, Terrain, groundY } from "./components/Valley";
import { FONT } from "./theme";
import type { Vec3 } from "./utils/animation";

// Folha de design do teste cristão: "Davi e Golias".
const SUN: Vec3 = [60, 10, -30];

export const DuskLight: React.FC = () => (
  <>
    <hemisphereLight args={["#b8d0f4", "#7a5a44", 0.95]} />
    <directionalLight position={SUN} intensity={3.1} color="#ffd6a8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} />
    <directionalLight position={[-30, 12, 30]} intensity={0.7} color="#9ab4ff" />
    <ambientLight intensity={0.32} color="#fff0e0" />
  </>
);

const Tile: React.FC<{ name: string; sub: string; w: number; h: number; pos: Vec3; target: Vec3; fov: number; glow?: number; plain?: boolean; scene: (f: number) => React.ReactNode }> = ({ name, sub, w, h, pos, target, fov, glow = 0.6, plain, scene }) => {
  const f = useCurrentFrame() + 30;
  const Cam = () => { usePose({ position: pos, target, fov }); return null; };
  return (
    <div style={{ position: "relative", width: w, height: h, overflow: "hidden", background: plain ? "radial-gradient(circle at 50% 40%,#5a4030 0%,#1a1210 85%)" : "#000", outline: "1px solid rgba(232,192,120,0.4)" }}>
      <ThreeCanvas width={w} height={h} gl={{ antialias: true }} shadows flat camera={{ fov, near: 0.05, far: 900, position: pos }}>
        <Cam />
        {plain ? null : <SkyDome sunDir={SUN} />}
        <DuskLight />
        {scene(f)}
        {glow > 0 ? <PostFx3D bloom={glow} threshold={0.8} /> : null}
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 16, top: 12, right: 12, fontFamily: FONT, color: "#fff", textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
        <div style={{ fontWeight: 900, fontSize: 24 }}>{name}</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: "#f4d9a8" }}>{sub}</div>
      </div>
    </div>
  );
};

const G = (x: number, z: number): Vec3 => [x, groundY(x, z), z];

const Valley: React.FC<{ f: number; armies?: boolean }> = ({ f, armies = true }) => (
  <group>
    <Terrain />
    <Stream f={f} />
    {[[-14, -9, 1], [9, -11, 2], [-8, 12, 3], [16, 10, 4], [3, -16, 5], [-20, 15, 6]].map(([x, z, sd], i) => <group key={i} position={G(x, z)} scale={1.1}><Terebinth seed={sd} /></group>)}
    {[[-4, -3], [6, 4], [-10, 3], [12, -4], [2, 7]].map(([x, z], i) => <group key={`r${i}`} position={G(x, z)}><Rock s={0.5 + (i % 3) * 0.3} seed={i} /></group>)}
    {armies ? (
      <group>
        {/* Israel (z < 0) e filisteus (z > 0) nos morros */}
        {Array.from({ length: 7 }, (_, i) => <group key={`t${i}`} position={G(-18 + i * 6, -24 - (i % 2) * 3)} rotation={[0, 0.3 * (i % 3), 0]}><Tent c={["#d8c8a0", "#c8b48a", "#b8a074"][i % 3]} s={1.2} /></group>)}
        {Array.from({ length: 7 }, (_, i) => <group key={`pt${i}`} position={G(-18 + i * 6, 25 + (i % 2) * 3)} rotation={[0, Math.PI + 0.3 * (i % 3), 0]}><Tent c={["#9a5a3a", "#8a4a34", "#7a5a42"][i % 3]} s={1.2} /></group>)}
        {Array.from({ length: 4 }, (_, i) => <group key={`b${i}`} position={G(-12 + i * 8, -20)}><Banner f={f} c="#2a4a8a" c2="#e8d8a8" seed={i} /></group>)}
        {Array.from({ length: 4 }, (_, i) => <group key={`pb${i}`} position={G(-12 + i * 8, 21)}><Banner f={f} c="#8a2a2a" c2="#1a1a1a" seed={i + 3} /></group>)}
        {Array.from({ length: 18 }, (_, i) => { const x = -13 + i * 1.5; const z = -17 - (i % 3) * 1.2; return <Figure key={`is${i}`} f={f} look={israelite(i)} position={G(x, z)} rotY={0} seed={i} props={{ spear: i % 3 === 0, shield: i % 2 === 0 }} />; })}
        {Array.from({ length: 18 }, (_, i) => { const x = -13 + i * 1.5; const z = 18 + (i % 3) * 1.2; return <Figure key={`ph${i}`} f={f} look={philistine(i)} position={G(x, z)} rotY={Math.PI} seed={i + 40} props={{ spear: i % 2 === 0, shield: true }} />; })}
      </group>
    ) : null}
  </group>
);

export const DaviSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#120c0a", padding: 24, fontFamily: FONT, color: "#fff" }}>
    <div style={{ fontWeight: 900, fontSize: 40, letterSpacing: 2 }}>FOLHA DE DESIGN · DAVI E GOLIAS <span style={{ color: "#f4c36a", fontSize: 22 }}>· 1 Samuel 17 · canal cristão (teste)</span></div>
    <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
      <Tile name="VALE DE ELÁ AO ENTARDECER" sub="Israel num morro, filisteus no outro, o riacho no meio · raios de sol e poeira" w={1250} h={640} pos={[-22, 9, -9]} target={[2, 1.2, 1]} fov={40} glow={0.7}
        scene={(f) => (<><Valley f={f} /><Figure f={f} look={GOLIAS} h={2.9} position={G(2, 4)} rotY={Math.PI - 0.2} props={{ spear: true, javelin: true, spearScale: 1.6 }} /><Figure f={f} look={DAVI} h={1.62} position={G(1, -3)} rotY={0.1} props={{ staff: true, bag: true }} pose={{ sling: Number.NaN }} /><GodRays from={[45, 14, -10]} to={[-5, 0, 2]} f={f} /><Dust f={f} center={[1, 0, 0]} R={10} /></>)} />
      <Tile name="GOLIAS ≈ 2,9 M" sub="escamas de bronze, penacho, perneiras, dardo às costas, lança enorme · o escudeiro vai à frente (1 Sm 17:4-7)" w={618} h={640} pos={[3.2, 2.2, 7.2]} target={[0, 1.55, 0]} fov={36} glow={0.5}
        scene={(f) => (<><Terrain /><Figure f={f} look={GOLIAS} h={2.9} position={G(0, 0)} rotY={0.45} props={{ spear: true, javelin: true, spearScale: 1.6 }} pose={{ laugh: 0.6 }} /><Figure f={f} look={philistine(1)} position={G(-0.95, 0.9)} rotY={0.5} seed={3} props={{ shield: true }} /></>)} />
    </div>
    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
      <Tile name="DAVI · JOVEM PASTOR" sub="túnica simples, cabelo cacheado, cajado, bolsa e funda" w={470} h={520} pos={[1.6, 1.35, 3.1]} target={[0, 1.1, 0]} fov={34} glow={0.4}
        scene={(f) => (<><Terrain /><Figure f={f} look={DAVI} h={1.62} position={G(0, 0)} rotY={0.3} props={{ staff: true, bag: true }} /><group position={G(-0.9, -0.7)}><Sheep f={f} /></group><group position={G(-1.4, 0.4)} rotation={[0, 0.8, 0]}><Sheep f={f} seed={2} /></group></>)} />
      <Tile name="A FUNDA GIRANDO" sub="corrida + funda (1 Sm 17:48-49)" w={470} h={520} pos={[2.4, 1.4, 3.2]} target={[0, 1.15, 0]} fov={38} glow={0.4}
        scene={(f) => (<><Terrain /><Figure f={f} look={DAVI} h={1.62} position={G(0, 0)} rotY={-0.5} props={{ bag: true }} pose={{ run: 0.8, armR: [-2.4, 0.4], sling: f * 0.6 }} /></>)} />
      <Tile name="REI SAUL" sub="coroa, manto real · a armadura que sobra em Davi (v. 38-39)" w={470} h={520} pos={[0.2, 1.4, 4.4]} target={[0.3, 1.05, 0]} fov={36} glow={0.4}
        scene={(f) => (<><Terrain /><Figure f={f} look={SAUL} h={1.9} position={G(-0.55, 0)} rotY={0.35} pose={{ armR: [-0.7, 0.3] }} /><Figure f={f} look={ARMOR_SAUL} h={1.62} position={G(0.75, 0.2)} rotY={-0.3} pose={{ armL: [0, -0.5], armR: [0, 0.5] }} /></>)} />
      <Tile name="EXÉRCITOS" sub="israelitas (lenços, túnicas) × filisteus (penacho, escamas)" w={470} h={520} pos={[0, 1.4, 6.8]} target={[0, 1.0, 0]} fov={36} glow={0.3}
        scene={(f) => (<><Terrain />{[0, 1, 2].map((i) => <Figure key={i} f={f} look={israelite(i)} position={G(-1.6 + i * 0.75, 0.2)} rotY={0.2} seed={i} props={{ spear: i !== 1, shield: true }} />)}{[0, 1, 2].map((i) => <Figure key={`p${i}`} f={f} look={philistine(i)} position={G(0.6 + i * 0.75, -0.2)} rotY={-0.2} seed={i + 9} props={{ spear: true, shield: i !== 2 }} />)}</>)} />
    </div>
    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
      <Tile name="ROSTOS DE PERTO" sub="Davi · Golias · Saul · israelita · filisteu" w={630} h={430} pos={[0, 1.66, 2.5]} target={[0, 1.55, 0]} fov={32} glow={0.3}
        scene={(f) => (<><Terrain /><group position={[-0.62, 0, 0]}><Figure f={f} look={DAVI} h={1.72} rotY={0.25} /></group><group position={[-0.05, -1.38, -0.4]}><Figure f={f} look={GOLIAS} h={2.9} rotY={0} pose={{ laugh: 0.5 }} /></group><group position={[0.6, -0.15, 0]}><Figure f={f} look={SAUL} h={1.9} rotY={-0.25} /></group><group position={[-1.12, 0, -0.3]}><Figure f={f} look={israelite(0)} rotY={0.35} /></group><group position={[1.12, 0, -0.3]}><Figure f={f} look={philistine(1)} rotY={-0.35} /></group></>)} />
      <Tile name="EFEITOS DO GOLPE" sub="rastro da pedra · onda de choque · poeira da queda" w={630} h={430} pos={[4.5, 2.2, 6]} target={[0.5, 1.4, 0]} fov={40} glow={1}
        scene={(f) => (<><Terrain /><StoneShot t={0.7} from={[-3, 1.6, 2]} to={[1.2, 2.6, 0]} /><Shockwave t={0.35} at={[1.2, 2.7, 0.1]} face={[0, 0.6, 0]} /><DustBurst t={0.35} at={G(1.5, -0.6)} /><Figure f={f} look={GOLIAS} h={2.9} position={G(1.5, -0.6)} rotY={-1.0} pose={{ fall: 0.45, armR: [-1.2, 0.6], armL: [-1.0, -0.6] }} props={{ javelin: true }} /></>)} />
      <div style={{ width: 590, height: 430, position: "relative", background: "linear-gradient(180deg,#2a1c3a 0%,#c8703a 70%,#f0a85a 100%)", outline: "1px solid rgba(232,192,120,0.4)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
        <div style={{ position: "absolute", left: 16, top: 12, fontWeight: 900, fontSize: 24, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>IDENTIDADE (PROVISÓRIA)</div>
        <div style={{ width: 120, height: 120, borderRadius: 60, background: "radial-gradient(circle,#fff4d8 0%,#f0b860 45%,#3a2010 100%)", boxShadow: "0 0 50px rgba(255,200,120,0.8)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 10, height: 64, background: "#3a2010", borderRadius: 3, position: "relative" }}><div style={{ position: "absolute", left: -18, top: 16, width: 46, height: 10, background: "#3a2010", borderRadius: 3 }} /></div>
        </div>
        <div style={{ marginTop: 14, fontWeight: 900, fontSize: 40, letterSpacing: 6, textShadow: "0 3px 12px rgba(0,0,0,0.6)" }}>[NOME DO CANAL]</div>
        <div style={{ marginTop: 6, fontWeight: 800, fontSize: 20, letterSpacing: 4, color: "#fff4d8" }}>HISTÓRIAS DA BÍBLIA EM 3D</div>
        <div style={{ marginTop: 16, display: "flex", gap: 10 }}>{["#2a1c3a", "#8a4a2a", "#c8703a", "#f0b860", "#fff4d8"].map((c) => <div key={c} style={{ width: 44, height: 22, background: c, borderRadius: 4, border: "1px solid #0006" }} />)}</div>
      </div>
    </div>
  </AbsoluteFill>
);
