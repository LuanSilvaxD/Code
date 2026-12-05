import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { AlgaeDrop, Cloud, DryGlobe, MarsGlobe, OceanSection } from "./components/Agua";
import { usePose } from "./components/CameraController";
import { Lighting } from "./components/Lighting";
import { Mascot } from "./components/Mascot";
import { Person } from "./components/Person";
import { PostFx3D } from "./components/PostFx3D";
import { Stars } from "./components/SpaceScene";
import { FONT } from "./theme";
import type { Vec3 } from "./utils/animation";

// Folha de design do "E se a água sumisse?".
const SpaceLight: React.FC = () => (
  <>
    <ambientLight intensity={0.45} color="#9aa0c8" />
    <directionalLight position={[-6, 3, 5]} intensity={2.4} color="#fff3dc" />
  </>
);

const Tile: React.FC<{ name: string; sub: string; w: number; h: number; pos: Vec3; target: Vec3; fov: number; space?: boolean; glow?: number; bg?: string; scene: (f: number) => React.ReactNode }> = ({ name, sub, w, h, pos, target, fov, space, glow = 0, bg, scene }) => {
  const f = useCurrentFrame() + 40;
  const Cam = () => { usePose({ position: pos, target, fov }); return null; };
  return (
    <div style={{ position: "relative", width: w, height: h, overflow: "hidden", background: bg ?? (space ? "radial-gradient(circle at 50% 40%,#141030 0%,#05040c 80%)" : "radial-gradient(circle at 50% 40%,#2a2350 0%,#0e0a1c 85%)"), outline: "1px solid rgba(139,92,246,0.35)" }}>
      <ThreeCanvas width={w} height={h} gl={{ antialias: true }} flat shadows camera={{ fov, near: 0.02, far: 2000, position: pos }}>
        <Cam />
        {space ? <><Stars count={500} radius={300} frame={f} /><SpaceLight /></> : <Lighting />}
        {scene(f)}
        {glow > 0 ? <PostFx3D bloom={glow} threshold={0.7} /> : null}
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 16, top: 12, right: 12, fontFamily: FONT, color: "#fff", textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
        <div style={{ fontWeight: 900, fontSize: 24 }}>{name}</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: "#d8ccff" }}>{sub}</div>
      </div>
    </div>
  );
};

/** Silhueta do corpo enchendo de água (2D). level 0..1. */
export const BodyWater: React.FC<{ level: number; size?: number }> = ({ level, size = 360 }) => {
  const H = 200, top = H - 190 * level;
  return (
    <svg width={size * 0.55} height={size} viewBox="0 0 110 200">
      <defs>
        <clipPath id="body">
          <circle cx="55" cy="22" r="18" />
          <path d="M30 46 Q55 38 80 46 L92 110 L80 112 L76 80 L74 190 L59 190 L56 125 L54 125 L51 190 L36 190 L34 80 L30 112 L18 110 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#body)">
        <rect x="0" y="0" width="110" height="200" fill="#2a2140" />
        <rect x="0" y={top} width="110" height={H} fill="#3d8fe0" />
        <path d={`M0 ${top} Q27 ${top - 4} 55 ${top} T110 ${top} V${top + 6} H0 Z`} fill="#8fd0ff" />
      </g>
      <g fill="none" stroke="#ece6ff" strokeWidth="3">
        <circle cx="55" cy="22" r="18" />
        <path d="M30 46 Q55 38 80 46 L92 110 L80 112 L76 80 L74 190 L59 190 L56 125 L54 125 L51 190 L36 190 L34 80 L30 112 L18 110 Z" />
      </g>
    </svg>
  );
};

export const AguaSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b0812", padding: 24, fontFamily: FONT, color: "#fff" }}>
    <div style={{ fontWeight: 900, fontSize: 40, letterSpacing: 2 }}>FOLHA DE DESIGN · E SE A ÁGUA SUMISSE? <span style={{ color: "#c4b5fd", fontSize: 22 }}>· profundidades esquemáticas (relevo exagerado)</span></div>
    <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
      {([["TERRA HOJE", 0, 0, 1], ["SEM ÁGUA", 1, 0, 0], ["VIRA UM MARTE", 1, 1, 0]] as const).map(([n, d, m, c], i) => (
        <Tile key={i} name={n} sub={i === 0 ? "oceanos, gelo e nuvens" : i === 1 ? "bacias marrons afundadas, sem gelo nem nuvens" : "ferrugem · ao lado, Marte de verdade (escala)"} w={612} h={420} pos={[0, 0.3, 3.6]} target={[i === 2 ? 0.35 : 0, 0, 0]} fov={36} space
          scene={(f) => (<><group position={[i === 2 ? -0.2 : 0, 0, 0]}><DryGlobe f={f} dry={d} mars={m} clouds={c} /></group>{i === 2 ? <group position={[1.25, 0.2, -0.4]}><MarsGlobe f={f} r={0.53} /></group> : null}</>)} />
      ))}
    </div>
    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
      <Tile name="DIORAMA · MAR CHEIO" sub="continente com rio e plantação · plataforma · talude · fundo · dorsal · fossa" w={930} h={480} pos={[0.2, 1.2, 15]} target={[0, -1.6, 0]} fov={40}
        scene={(f) => (<><OceanSection f={f} level={1} /><Mascot frame={f} position={[-4.6, 0.56, 1.4]} scale={0.45} rotY={0.4} wave={1} /></>)} />
      <Tile name="DIORAMA · SEM ÁGUA" sub="o fundo aparece · rio vira vala · plantas murcham" w={930} h={480} pos={[0.2, 1.2, 15]} target={[0, -1.6, 0]} fov={40}
        scene={(f) => (<><OceanSection f={f} level={0} river={0} wilt={1} /><Mascot frame={f} position={[1.8, -2.4, 1.2]} scale={0.45} rotY={-0.3} sad={1} /></>)} />
    </div>
    <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
      <Tile name="FOSSA DAS MARIANAS" sub="o buraco mais fundo (seco)" w={450} h={500} pos={[6.8, -1.6, 6]} target={[5.4, -3.2, 0]} fov={38}
        scene={(f) => (<><OceanSection f={f} level={0} river={0} wilt={1} /><Mascot frame={f} position={[5.47, -4.3, 1.0]} scale={0.25} rotY={-0.6} surprise={1} /></>)} />
      <Tile name="NUVENS" sub="somem junto com o vapor" w={450} h={500} pos={[0, 0.4, 5]} target={[0, 0.2, 0]} fov={40} bg="linear-gradient(180deg,#5aa0e0 0%,#bcdcf2 100%)"
        scene={() => (<><group position={[-0.6, 0.8, 0]}><Cloud k={1} seed={1} /></group><group position={[0.8, -0.2, -0.5]} scale={0.8}><Cloud k={0.55} seed={2} /></group></>)} />
      <Tile name="ALGAS MICROSCÓPICAS" sub="fazem cerca de metade do oxigênio · bolhas de O₂" w={450} h={500} pos={[0, 0, 5.8]} target={[0, 0, 0]} fov={40} glow={0.8}
        scene={(f) => <AlgaeDrop f={f} algae={1} />} />
      <div style={{ width: 456, height: 500, position: "relative", background: "radial-gradient(circle at 50% 40%,#2a2350 0%,#0e0a1c 85%)", outline: "1px solid rgba(139,92,246,0.35)", display: "flex", alignItems: "center", justifyContent: "center", gap: 26 }}>
        <div style={{ position: "absolute", left: 16, top: 12, textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
          <div style={{ fontWeight: 900, fontSize: 24 }}>CORPO ≈ 60% ÁGUA</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#d8ccff" }}>silhueta enche até 60% · + pessoa e mascote em escala</div>
        </div>
        <div style={{ marginTop: 40 }}><BodyWater level={0.6} size={330} /></div>
        <div style={{ width: 200, height: 330, marginTop: 40 }}>
          <ThreeCanvas width={200} height={330} gl={{ antialias: true }} flat camera={{ fov: 30, near: 0.02, far: 100, position: [0, 1.0, 6] }}>
            <Lighting />
            <PersonMascot />
          </ThreeCanvas>
        </div>
      </div>
    </div>
  </AbsoluteFill>
);

const PersonMascot: React.FC = () => {
  const f = useCurrentFrame() + 40;
  const Cam = () => { usePose({ position: [0, 0.95, 6], target: [0, 0.85, 0], fov: 30 }); return null; };
  return (<><Cam /><Person frame={f} position={[-0.35, 0, 0]} rotY={0.3} seed={3} /><Mascot frame={f} position={[0.45, 0, 0.2]} scale={0.95} rotY={-0.3} sad={1} /></>);
};
