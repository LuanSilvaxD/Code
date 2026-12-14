import { useCurrentFrame } from "remotion";
import { clamp, EASE, type Vec3 } from "../utils/animation";
import { SCENE_FRAMES, VO_KEYS, wordLocal, type VoKey } from "../utils/timing";
import { ARMOR_SAUL, DAVI, Figure, GOLIAS, SAUL, israelite, philistine } from "./Biblical";
import { Banner, Dust, DustBurst, GodRays, Rock, Shockwave, SkyDome, StoneShot, Stream, Tent, Terebinth, Terrain, groundY } from "./Valley";

// Mundo único de "Davi e Golias" (1 Sm 17): o Vale de Elá ao entardecer, os dois exércitos nos morros,
// e os personagens dirigidos quadro a quadro pela narração (palavra → frame global).

export const SUN: Vec3 = [60, 10, -30];
const SF = (k: VoKey) => SCENE_FRAMES[VO_KEYS.indexOf(k)].from;
const SE = (k: VoKey) => SF(k) + SCENE_FRAMES[VO_KEYS.indexOf(k)].durationInFrames;
/** Frame GLOBAL da palavra i da fala k. */
export const GW = (k: VoKey, i: number) => SF(k) + wordLocal(k, i);
const ramp = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1, b - a), 0, 1);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const G = (x: number, z: number): Vec3 => [x, groundY(x, z), z];

// marcações do vale
export const GOL: Vec3 = G(1.0, 4.0); // Golias (olha para −z, para Israel)
export const D0: Vec3 = G(0.6, -3.4); // Davi diante de Golias
export const D1: Vec3 = G(0.6, -0.6); // Davi depois da corrida
export const FOREHEAD: Vec3 = [GOL[0], GOL[1] + 2.84, GOL[2] - 0.2];
export const STREAM_SPOT: Vec3 = G(-3, -1.5); // onde Davi escolhe as pedras
export const SAUL_AT: Vec3 = G(-6.2, -11.9);
export const DAVI_CAMP: Vec3 = G(-7.7, -12);

/** Momentos-chave (frames globais), usados também por scenes.ts e pelo áudio. */
export const T = {
  armorOn: () => GW("s4", 5),
  armorOff: () => GW("s4", 8) + 4,
  stones: () => GW("s4", 9),
  runEnd: () => GW("s6", 4),
  spin: () => GW("s6", 2),
  release: () => GW("s6", 8),
  impact: () => GW("s6", 9),
  fallStart: () => GW("s6", 14) + 6,
  fallEnd: () => GW("s6", 14) + 22,
};

const DuskLight: React.FC = () => (
  <>
    <hemisphereLight args={["#b8d0f4", "#7a5a44", 0.9]} />
    <directionalLight position={SUN} intensity={3.2} color="#ffd6a8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-near={1} shadow-camera-far={160} shadow-bias={-0.0004} shadow-normalBias={0.04} />
    {/* contraluz fria: recorta as silhuetas contra o vale */}
    <directionalLight position={[-40, 14, 30]} intensity={0.9} color="#9ab4ff" />
    <ambientLight intensity={0.28} color="#fff0e0" />
    <fog attach="fog" args={["#e2b08a", 38, 150]} />
  </>
);

const ISRAEL = Array.from({ length: 22 }, (_, i) => ({ x: -8 + (i % 11) * 1.6 + (i >= 11 ? 0.8 : 0), z: i >= 11 ? -16.9 : -15.5, i }));
const PHILI = Array.from({ length: 22 }, (_, i) => ({ x: -8 + (i % 11) * 1.6 + (i >= 11 ? 0.8 : 0), z: i >= 11 ? 16.9 : 15.5, i }));
const FIVE: Vec3[] = [-3.45, -3.2, -2.95, -2.7, -2.5].map((x, i) => G(x, -0.75 - 0.12 * (i % 2)));

export const World: React.FC = () => {
  const f = useCurrentFrame();
  const inScene = (k: VoKey) => f >= SF(k) && f < SE(k);
  const after = (k: VoKey) => f >= SF(k);

  /* ---------------- Golias */
  const fall = EASE.in(ramp(f, T.fallStart(), T.fallEnd()));
  const hit = ramp(f, T.impact(), T.impact() + 4) * (1 - ramp(f, T.impact() + 8, T.impact() + 40));
  const wobble = f > T.impact() && f < T.fallStart() ? Math.sin((f - T.impact()) / 5) * 0.08 : 0;
  const golLaugh = inScene("s1") ? 0.4 + 0.4 * Math.max(0, Math.sin(f / 7)) * ramp(f, GW("s1", 4), GW("s1", 6))
    : inScene("s2") ? 0.35 * ramp(f, GW("s2", 14), GW("s2", 18))
    : inScene("s5") ? (f < GW("s5", 4) ? 0.7 + 0.3 * Math.abs(Math.sin(f / 4)) : 0.25) : 0;
  const golArmL: [number, number] = inScene("s1") && f > GW("s1", 4) ? [-2.4 + 0.2 * Math.sin(f / 6), -0.35]
    : inScene("s5") && f < GW("s5", 4) ? [-1.45, -0.1]
    : f > T.impact() && f < T.fallEnd() ? [-1.2 * hit - 0.6 * fall, -0.5 - 0.6 * fall] : [0.05, -0.16];
  const golias = (
    <Figure f={f} look={GOLIAS} h={2.9} position={GOL} rotY={Math.PI + wobble}
      pose={{ laugh: golLaugh, fall, head: f > T.impact() ? [-0.55 * hit + 0.3 * fall, 0] : undefined, armL: golArmL, armR: f > T.impact() ? [-0.9 * fall, 0.5 * fall + 0.16] : undefined }}
      props={{ spear: !(f > T.impact()), javelin: true, spearScale: 1.6 }} />
  );
  // a lança cai ao lado depois do golpe
  const spearDown = f > T.impact() ? (
    <group position={[GOL[0] + 0.7, GOL[1] + 0.06, GOL[2] - 0.4]} rotation={[0, 0.3, Math.PI / 2 - 0.02]}>
      <mesh castShadow><cylinderGeometry args={[0.036, 0.042, 4.6, 10]} /><meshStandardMaterial color="#6a4a2a" roughness={0.9} /></mesh>
      <mesh position={[0, 2.55, 0]}><coneGeometry args={[0.07, 0.56, 8]} /><meshStandardMaterial color="#9aa0a8" metalness={0.7} roughness={0.3} /></mesh>
    </group>
  ) : null;

  /* ---------------- escudeiro de Golias (1 Sm 17:7) */
  const flee = ramp(f, SF("s7"), SE("s7"));
  const shieldBearer = (
    <Figure f={f} look={philistine(1)} seed={7} position={f > T.fallEnd() ? G(-0.3, 2.8 + 9 * flee) : G(-0.3, 2.8)} rotY={f > T.fallEnd() ? 0 : Math.PI}
      pose={f > T.fallEnd() ? { run: 1 } : {}} props={{ shield: true }} />
  );

  /* ---------------- Davi */
  let davi: React.ReactNode = null;
  if (after("s3")) {
    if (inScene("s3")) {
      const p = ramp(f, SF("s3"), SE("s3") - 4);
      davi = <Figure f={f} look={DAVI} h={1.62} position={G(mix(-12, -7.7, p), -12)} rotY={Math.PI / 2} pose={{ walk: p < 1 ? 1 : 0 }} props={{ staff: true, bag: true }} />;
    } else if (inScene("s4") && f < T.stones()) {
      const armored = f >= T.armorOn() && f < T.armorOff();
      const shake = f > GW("s4", 7) && f < T.armorOff() + 14 ? Math.sin((f - GW("s4", 7)) / 3) * 0.35 : 0;
      davi = <Figure f={f} look={armored ? ARMOR_SAUL : DAVI} h={1.62} position={DAVI_CAMP} rotY={Math.PI / 2 - 0.3} pose={{ armL: armored ? [0, -0.45] : undefined, armR: armored ? [0, 0.45] : undefined, head: [armored ? 0.3 : 0, shake] }} props={{ bag: !armored }} />;
    } else if (inScene("s4")) {
      davi = <Figure f={f} look={DAVI} h={1.62} position={STREAM_SPOT} rotY={0} pose={{ lean: 0.5, armR: [-1.25 - 0.15 * Math.sin(f / 6), 0.12], armL: [-0.4, -0.2], head: [0.35, 0] }} props={{ bag: true }} />;
    } else if (inScene("s5")) {
      davi = <Figure f={f} look={DAVI} h={1.62} position={D0} rotY={0} pose={{ head: [-0.12, 0] }} props={{ staff: true, bag: true }} />;
    } else if (inScene("s6")) {
      const p = EASE.inOut(ramp(f, SF("s6"), T.runEnd()));
      const spinning = f >= T.spin() && f < T.release();
      const thrown = f >= T.release();
      const pos: Vec3 = G(0.6, mix(D0[2], D1[2], p));
      davi = <Figure f={f} look={DAVI} h={1.62} position={pos} rotY={0}
        pose={{ run: p < 1 ? 1 : 0, armR: spinning ? [-2.75, 0.35] : thrown ? [-1.35 + 0.6 * ramp(f, T.release(), T.release() + 20), 0.2] : undefined, sling: spinning ? (f - T.spin()) * 0.85 : Number.NaN, lean: thrown ? 0.15 * (1 - ramp(f, T.release(), T.release() + 20)) : 0 }} props={{ bag: true }} />;
    } else {
      const look = ramp(f, GW("s7", 7), GW("s7", 10));
      davi = <Figure f={f} look={DAVI} h={1.62} position={D1} rotY={0} pose={{ head: [0.35 * (1 - look) - 0.35 * look, 0], armL: [-0.25 * look, -0.25], armR: [-0.25 * look, 0.25] }} props={{ bag: true }} />;
    }
  }

  /* ---------------- Saul (só na tenda, s4) */
  const saul = inScene("s4") && f < T.stones() ? (
    <Figure f={f} look={SAUL} h={1.9} position={SAUL_AT} rotY={-Math.PI / 2 + 0.35} pose={{ armR: f > GW("s4", 3) && f < T.armorOff() ? [-0.95, 0.35] : undefined, head: [0, 0.1] }} />
  ) : null;

  /* ---------------- exércitos */
  const back = ramp(f, GW("s1", 11), GW("s1", 14));
  const cheer = after("s7") ? ramp(f, SF("s7") + 6, SF("s7") + 20) : 0;
  const israel = ISRAEL.map(({ x, z, i }) => {
    const front = z > -16;
    const zz = z - (front && inScene("s1") ? 0.7 * back : front && f > SE("s1") ? 0.7 : 0);
    const jump = cheer * Math.max(0, Math.sin(f / 5 + i * 1.3)) * 0.14;
    const p = G(x, zz);
    return (
      <Figure key={`is${i}`} f={f} look={israelite(i)} seed={i} position={[p[0], p[1] + jump, p[2]]} rotY={0}
        pose={cheer > 0 ? { armR: [-2.7 * cheer, 0.35], armL: [-2.5 * cheer * (i % 2), -0.35] } : inScene("s1") && front && back > 0 && back < 1 ? { walk: 1, phase: -f * 0.25 } : {}}
        props={{ spear: i % 3 === 0 && cheer === 0, shield: i % 2 === 0 }} />
    );
  });
  const phili = PHILI.map(({ x, z, i }) => {
    const run = after("s7") ? ramp(f, SF("s7") + 4 + (i % 5) * 3, SF("s7") + 12 + (i % 5) * 3) : 0;
    const zz = z + run * (f - SF("s7")) * 0.09;
    if (zz > 40) return null;
    return <Figure key={`ph${i}`} f={f} look={philistine(i)} seed={i + 40} position={G(x, zz)} rotY={run > 0 ? 0 : Math.PI} pose={run > 0 ? { run: 1 } : {}} props={{ spear: i % 2 === 0, shield: true }} />;
  });

  /* ---------------- efeitos */
  const stoneT = ramp(f, T.release(), T.impact());
  const handPos: Vec3 = [D1[0] + 0.25, D1[1] + 1.95, D1[2] + 0.2];
  const shock = ramp(f, T.impact(), T.impact() + 16);
  const land = ramp(f, T.fallEnd(), T.fallEnd() + 45);
  const fiveStones = inScene("s4") && f >= T.stones()
    ? FIVE.map((p, i) => {
        const at = GW("s4", 16) + i * 4;
        const glow = ramp(f, at, at + 3) * (1 - ramp(f, at + 8, at + 16));
        const gone = f > at + 16;
        return gone ? null : (
          <mesh key={i} position={[p[0], p[1] + 0.05 + 0.08 * glow, p[2]]} scale={[1.1, 0.6, 0.9]} castShadow>
            <sphereGeometry args={[0.05, 12, 9]} />
            <meshStandardMaterial color="#d8d0c0" roughness={0.35} emissive="#ffd08a" emissiveIntensity={2.2 * glow} />
          </mesh>
        );
      })
    : null;

  return (
    <group>
      <DuskLight />
      <SkyDome sunDir={SUN} />
      <Terrain />
      <Stream f={f} />
      {[[-14, -9, 1], [9, -11, 2], [-8, 12, 3], [16, 10, 4], [9, -22, 5], [-20, 15, 6], [-16, -14, 7], [12, 16, 8]].map(([x, z, sd], i) => <group key={i} position={G(x, z)} scale={1.1}><Terebinth seed={sd} /></group>)}
      {[[-4, -3], [6, 4], [-10, 3], [12, -4], [2, 7], [-5, -8], [4, -9]].map(([x, z], i) => <group key={`r${i}`} position={G(x, z)}><Rock s={0.5 + (i % 3) * 0.3} seed={i} /></group>)}
      {/* acampamento de Israel e dos filisteus */}
      {Array.from({ length: 8 }, (_, i) => <group key={`t${i}`} position={G(-16 + i * 4.6, -21 - (i % 2) * 2.5)} rotation={[0, 0.3 * (i % 3), 0]}><Tent c={["#d8c8a0", "#c8b48a", "#b8a074"][i % 3]} s={1.2} /></group>)}
      <group position={G(-4.6, -16.2)} rotation={[0, Math.PI / 2 + 0.25, 0]}><Tent c="#6a2a3a" s={1.7} /></group>
      {Array.from({ length: 8 }, (_, i) => <group key={`pt${i}`} position={G(-16 + i * 4.6, 21 + (i % 2) * 2.5)} rotation={[0, Math.PI + 0.3 * (i % 3), 0]}><Tent c={["#9a5a3a", "#8a4a34", "#7a5a42"][i % 3]} s={1.2} /></group>)}
      {Array.from({ length: 4 }, (_, i) => <group key={`b${i}`} position={G(-10 + i * 7, -18.5)}><Banner f={f} c="#2a4a8a" c2="#e8d8a8" seed={i} /></group>)}
      {Array.from({ length: 4 }, (_, i) => <group key={`pb${i}`} position={G(-10 + i * 7, 18.5)}><Banner f={f} c="#8a2a2a" c2="#1a1a1a" seed={i + 3} /></group>)}
      {israel}
      {phili}
      {golias}
      {spearDown}
      {shieldBearer}
      {davi}
      {saul}
      {fiveStones}
      {/* régua de altura ao lado de Golias (s2) */}
      {f >= GW("s2", 5) && f < GW("s2", 9) + 14 ? (() => {
        const g = ramp(f, GW("s2", 5), GW("s2", 5) + 14) * (1 - ramp(f, GW("s2", 9) + 4, GW("s2", 9) + 14));
        return (
          <group position={[GOL[0] + 0.85, GOL[1], GOL[2] - 0.1]}>
            <mesh position={[0, 1.45 * g, 0]} scale={[1, g, 1]}><boxGeometry args={[0.03, 2.9, 0.03]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
            {[0, 1, 2].map((m) => <mesh key={m} position={[-0.06, m, 0]} visible={m <= 2.9 * g}><boxGeometry args={[0.14, 0.02, 0.02]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>)}
            <mesh position={[0, 2.9 * g, 0]}><boxGeometry args={[0.3, 0.035, 0.035]} /><meshBasicMaterial color="#fff2c8" toneMapped={false} /></mesh>
          </group>
        );
      })() : null}
      <StoneShot t={stoneT} from={handPos} to={FOREHEAD} />
      <Shockwave t={shock} at={FOREHEAD} />
      <DustBurst t={land} at={G(GOL[0], GOL[2] - 1.7)} s={1.7} />
      <GodRays from={[45, 14, -14]} to={[-5, 0, 2]} f={f} k={after("s7") ? 1.6 : 1} />
      <Dust f={f} center={[0, 0, -2]} R={12} n={120} />
    </group>
  );
};
