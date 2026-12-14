/**
 * Davi e Golias v2 — 28 planos (~1,9 s) no Vale de Elá em diorama (skill lowpoly-3d-art-director).
 * Os cortes saem das palavras da narração (vo.json); momentos-chave batem com o áudio de scenes.ts (T.*).
 */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { T } from "../components/World";
import { Character, Emotion, Look, Metal, Pose } from "../lp/characters";
import { DAVI, DAVI_ARMOR, elahHeight, ElahWorld, ESCUDEIRO, GOLIAS, israelite, R, SAUL, Sheep, streamZ, WATER_Y } from "../lp/Elah";
import { Atmosphere, DioramaLights, PALETTES } from "../lp/lowpoly";
import { DURATION, f, VO_START, voWords, type VoKey } from "../utils/timing";

type V3 = [number, number, number];
const P = PALETTES.dourado;
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const easeOut = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const easeIn = (x: number) => Math.pow(cl(x), 2.2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const h = (x: number, z: number) => elahHeight(x, z);
const at = (x: number, z: number, dy = 0): V3 => [x, h(x, z) + dy, z];
/** spring simples 0→1 com overshoot. */
const spr = (lf: number, delay = 0, dur = 14) => { const t = cl((lf - delay) / dur); return 1 - Math.exp(-6 * t) * Math.cos(t * 9); };

/** Frame absoluto em que a palavra começa (com 4 frames de antecipação no corte). */
export const A = (k: VoKey, i: number, pre = 4) => Math.max(0, f(VO_START[k] + (voWords(k)[i]?.start ?? 0)) - pre);

export const SHOTS: { id: string; start: number }[] = [
  ["P1", 0], ["P2", A("s1", 3)], ["P3", A("s1", 6)], ["P4", A("s1", 10)],
  ["P5", A("s2", 0)], ["P6", A("s2", 2)], ["P7", A("s2", 9)], ["P8", A("s2", 15)],
  ["P9", A("s3", 0)], ["P10", A("s3", 4)], ["P11", A("s3", 7)],
  ["P12", A("s4", 0)], ["P13", A("s4", 4)], ["P14", A("s4", 7)], ["P15", A("s4", 9)], ["P16", A("s4", 15)],
  ["P17", A("s5", 0)], ["P18", A("s5", 3)], ["P19", A("s5", 6)], ["P20", A("s5", 12)],
  ["P21", A("s6", 0)], ["P22", A("s6", 2)], ["P23", A("s6", 5)], ["P24", T.impact() - 3], ["P25", A("s6", 14)],
  ["P26", A("s7", 0)], ["P27", A("s7", 7)], ["P28", A("s7", 12)],
].map(([id, start]) => ({ id: id as string, start: start as number }));

export const shotAt = (frame: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && frame >= SHOTS[i + 1].start) i++;
  const start = SHOTS[i].start, end = SHOTS[i + 1]?.start ?? DURATION;
  return { i, id: SHOTS[i].id, lf: frame - start, d: end - start, t: (frame - start) / (end - start), start };
};

/* ------------------------------------------------------------------ posições */
const GOL: [number, number] = [1.0, -3.6];
const GS = 1.65; // escala de Golias (≈ 2,9 m)
const D0: [number, number] = [0.6, -0.5]; // Davi no meio do vale
const D1: [number, number] = [0.85, -1.3]; // fim da corrida
const DW: [number, number] = [-6.6, 4.0]; // Davi chegando na encosta de Israel
const SAUL_P: [number, number] = [-3.68, 6.45];
const DS: [number, number] = [-3.5, 5.3]; // Davi diante de Saul
const SZ = streamZ(2);
const DK: [number, number] = [1.15, SZ + 1.45]; // Davi ajoelhado no riacho

/** ciclo de caminhada/corrida. */
const walk = (ph: number, amp = 0.5): Pose => {
  const s = Math.sin(ph);
  return { hipL: s * amp, hipR: -s * amp, kneeL: Math.max(0, -s) * amp * 1.4, kneeR: Math.max(0, s) * amp * 1.4, shoulderL: [-s * amp * 0.8, 0.12], shoulderR: [s * amp * 0.8, -0.12], elbowL: 0.4, elbowR: 0.4 };
};

/* ------------------------------------------------------------------ efeitos 3D */
const Dust: React.FC<{ p: V3; t: number; n?: number; spread?: number; color?: string; size?: number }> = ({ p, t, n = 14, spread = 1, color = "#c9a87a", size = 0.12 }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + i * 0.7;
        const r = easeOut(t) * spread * (0.6 + ((i * 37) % 10) / 20);
        return (
          <mesh key={i} position={[Math.cos(a) * r, easeOut(t) * spread * 0.35 * (0.4 + (i % 3) * 0.3), Math.sin(a) * r]} scale={size * (0.6 + t * 1.6)}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial flatShading color={color} roughness={0.9} metalness={0} transparent opacity={0.75 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Poeira dourada flutuando na luz (como nas referências). */
const Motes: React.FC<{ c: V3; r?: number; n?: number }> = ({ c, r = 1.6, n = 40 }) => {
  const frame = useCurrentFrame();
  return (
    <group position={c}>
      {Array.from({ length: n }, (_, i) => {
        const a = i * 2.399, k = ((i * 53) % 100) / 100;
        const x = Math.cos(a + frame * 0.004) * r * k + Math.sin(frame * 0.02 + i) * 0.05;
        const z = Math.sin(a + frame * 0.004) * r * k;
        const y = ((k * 2.3 + frame * 0.004 * (0.5 + k)) % 1.6) - 0.6;
        const tw = 0.5 + 0.5 * Math.sin(frame * 0.15 + i * 1.7);
        return (
          <mesh key={i} position={[x, y, z]} scale={0.008 + 0.01 * k}>
            <sphereGeometry args={[1, 5, 4]} />
            <meshBasicMaterial color="#ffe2a0" transparent opacity={0.35 + 0.55 * tw} toneMapped={false} fog={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Glow: React.FC<{ p: V3; s: number; color?: string; o?: number }> = ({ p, s, color = "#ffd27a", o = 1 }) => (
  <mesh position={p} scale={s}>
    <sphereGeometry args={[1, 10, 8]} />
    <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} fog={false} depthWrite={false} />
  </mesh>
);

/** Pedra lisa da funda + rastro dourado. */
const Stone: React.FC<{ p: V3; trail?: V3[] }> = ({ p, trail = [] }) => (
  <>
    <mesh position={p} scale={[0.05, 0.04, 0.045]} castShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial flatShading color="#d8d0c0" roughness={0.45} metalness={0} />
    </mesh>
    {trail.map((q, i) => <Glow key={i} p={q} s={0.045 * (1 - i / trail.length)} o={0.75 * (1 - i / trail.length)} />)}
  </>
);

const Ring: React.FC<{ p: V3; t: number; r?: number; face?: V3 }> = ({ p, t, r = 1.2, face = [0, 0, 0] }) =>
  t <= 0 || t >= 1 ? null : (
    <mesh position={p} rotation={face} scale={0.05 + easeOut(t) * r}>
      <torusGeometry args={[1, 0.06, 6, 28]} />
      <meshBasicMaterial color="#fff0c4" transparent opacity={1 - t} toneMapped={false} fog={false} depthWrite={false} />
    </mesh>
  );

/** Sol visível no céu (fora da névoa). */
const SunDisc: React.FC<{ az: number; el: number }> = ({ az, el }) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, d = 70;
  const p: V3 = [Math.cos(e) * Math.sin(a) * d, Math.sin(e) * d, Math.cos(e) * Math.cos(a) * d];
  return (
    <>
      <Glow p={p} s={3.2} color="#fff1c8" />
      <Glow p={p} s={6.5} color="#ffc070" o={0.35} />
    </>
  );
};

/* ------------------------------------------------------------------ câmera */
const CamRig: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as any;
  camera.position.set(...pos);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  return null;
};

/* ------------------------------------------------------------------ atores */
const Golias: React.FC<{ pose?: Pose; emotion?: Emotion; z?: number; fall?: number }> = ({ pose, emotion = "raiva", z = GOL[1], fall = 0 }) => (
  <group position={at(GOL[0], z, -0.02)} rotation={[fall * (Math.PI / 2 - 0.06), 0, 0]}>
    <Character look={GOLIAS} scale={GS} emotion={emotion} seed={2} pose={pose ?? { shoulderR: [0.3, -0.12], elbowR: 0.5, shoulderL: [0.15, 0.2], elbowL: 0.4 }} />
  </group>
);
const Davi: React.FC<{ p: [number, number]; rot?: number; pose?: Pose; emotion?: Emotion; look?: Look; dy?: number }> = ({ p, rot = Math.PI, pose, emotion = "neutro", look = DAVI, dy = 0 }) => (
  <Character look={look} position={at(p[0], p[1], dy - 0.02)} rotation={rot} pose={pose} emotion={emotion} seed={1} />
);

type Plan = { pos: V3; look: V3; fov?: number; az?: number; el?: number; world?: { armies?: boolean; cheer?: number; flee?: number }; golias?: React.ReactNode | null; davi?: React.ReactNode | null; extra?: React.ReactNode; motes?: V3 };

const plan = (id: string, lf: number, d: number, t: number, frame: number): Plan => {
  const gx = GOL[0], gz = GOL[1], gh = h(gx, gz);
  switch (id) {
    case "P1":
      return { pos: lv([31, 19, 29], [24, 10.5, 22], ease(t)), look: [0, -0.6, 0], fov: 34 };
    case "P2": {
      const az = lerp(-95, 150, t);
      return { pos: lv([-30, 16, 27], [-28, 15, 25], t), look: [0, -0.5, 0], fov: 34, az, el: 40 + Math.sin(t * Math.PI) * 14, extra: <SunDisc az={az} el={18 + Math.sin(t * Math.PI) * 30} /> };
    }
    case "P3": {
      const cz = 7.5;
      return { pos: lv([0.8, h(0.8, cz) + 2.4, cz + 0.7], [0.6, h(0.6, cz) + 2.2, cz + 0.3], t), look: [0.8, 1.0, -3], fov: 36 };
    }
    case "P4": {
      const back = spr(lf, d * 0.55, 12) * 0.35;
      const faces = [-0.62, 0, 0.62].map((x, i) => (
        <Character key={i} look={israelite(i * 3 + 1)} position={at(x, 3.7 + back + i * 0.05, -0.02)} rotation={Math.PI + (i - 1) * 0.15} emotion="medo" seed={40 + i}
          pose={{ shoulderL: [0.35, 0.2], elbowL: 0.6, shoulderR: [0.2 + back, -0.15], elbowR: 0.5, headTilt: 0.12, headYaw: (1 - i) * 0.2, hipL: -back * 0.6, kneeL: back * 0.4 }} />
      ));
      return { pos: lv([0.15, h(0, 3.7) + 1.75, -0.9], [0.1, h(0, 3.7) + 1.72, -0.3], ease(t)), look: [0, h(0, 3.7) + 1.55, 3.7], fov: 30, az: 200, extra: <>{faces}</>, motes: [0, h(0, 3.2) + 1.7, 3.2] };
    }
    case "P5": {
      const stepAt = f(VO_START.s2 + (voWords("s2")[1]?.start ?? 0)) - SHOTS[4].start; // "Golias" = baque
      const st = cl(lf / Math.max(1, stepAt));
      const z = gz - 0.55 + 0.55 * ease(st);
      const ph = st * Math.PI;
      return {
        pos: [gx + 1.5, gh + 0.32, gz + 3.3], look: [gx + 0.05, gh + 0.45, gz + 0.1], fov: 36, az: 30,
        golias: <Golias z={z} pose={{ hipL: Math.sin(ph) * 0.45, kneeL: Math.sin(ph) * 0.35, hipR: -0.15, shoulderR: [0.3, -0.12], elbowR: 0.5, shoulderL: [-0.2, 0.2] }} />,
        extra: <Dust p={at(gx - 0.15, gz + 0.25, 0.02)} t={(lf - stepAt) / 26} n={18} spread={0.9} size={0.08} />,
      };
    }
    case "P6":
      return {
        pos: lv([gx + 1.4, gh + 0.4, gz + 2.3], [gx + 1.5, gh + 0.9, gz + 2.6], ease(t)), look: lv([gx, gh + 0.5, gz], [gx, gh + 2.85, gz], ease(t)), fov: 40, az: 20, el: 38,
        extra: <Character look={israelite(5)} position={at(gx + 0.95, gz + 0.35, -0.02)} rotation={-0.5} emotion="medo" seed={77} pose={{ headTilt: -0.35, shoulderL: [0.2, 0.15], elbowL: 0.5 }} />,
      };
    case "P7": {
      const a = lerp(0.3, 0.85, ease(t));
      return { pos: [gx + Math.sin(a) * 2.4, gh + 2.3, gz + Math.cos(a) * 2.4], look: [gx, gh + 2.0, gz], fov: 32, az: 40 + t * 30 };
    }
    case "P8": {
      const up = ease(t * 1.5);
      return {
        pos: lv([gx + 1.6, gh + 1.7, gz + 4.6], [gx + 1.3, gh + 1.75, gz + 4.1], t), look: [gx, gh + 1.9, gz], fov: 36,
        golias: <Golias pose={{ shoulderR: [0.3 + up * 0.9, -0.15], elbowR: 0.5 - up * 0.3, shoulderL: [0.25, 0.2], elbowL: 0.5, headYaw: -0.1 }} />,
        extra: <Character look={{ ...ESCUDEIRO, shield: "#b08a42" }} position={at(gx - 0.35, gz + 1.25, -0.02)} rotation={0.1} seed={5} pose={{ shoulderL: [1.25, -0.1], elbowL: 1.1, headTilt: 0.05 }} />,
      };
    }
    case "P9": {
      const x = lerp(DW[0] - 2.0, DW[0], t);
      const hd = h(x, DW[1]);
      return {
        pos: [x + 0.9, hd + 1.6, DW[1] - 4.2], look: [x - 0.3, hd + 0.9, DW[1]], fov: 36, az: 200, world: { armies: true },
        davi: <Davi p={[x, DW[1]]} rot={Math.PI / 2} pose={{ ...walk(lf * 0.32, 0.45), shoulderR: [0.15 + Math.sin(lf * 0.32) * 0.3, -0.12] }} />,
        extra: <>{[0, 1, 2].map((i) => <Sheep key={i} x={x - 1.0 - i * 0.55} z={DW[1] + (i - 1) * 0.35} rot={Math.PI / 2} seed={i + 2} />)}</>,
        motes: [x, hd + 1.0, DW[1] - 0.6],
      };
    }
    case "P10": {
      const hd = h(DW[0], DW[1]);
      return {
        pos: lv([DW[0] + 0.3, hd + 1.76, DW[1] - 1.35], [DW[0] + 0.22, hd + 1.74, DW[1] - 1.05], ease(t)), look: [DW[0], hd + 1.7, DW[1]], fov: 32, az: 205,
        davi: <Davi p={DW} rot={Math.PI} emotion={t > 0.45 ? "surpresa" : "neutro"} pose={{ headTilt: t > 0.45 ? -0.05 : 0.05, shoulderR: [0.2, -0.1], elbowR: 0.5 }} />,
        motes: [DW[0], hd + 1.7, DW[1] - 0.5],
      };
    }
    case "P11": {
      const hd = h(DW[0], DW[1]);
      return {
        pos: lv([DW[0] + 0.5, hd + 1.95, DW[1] + 0.95], [DW[0] + 0.42, hd + 1.92, DW[1] + 0.8], t), look: [gx, gh + 1.6, gz], fov: 30,
        davi: <Davi p={DW} rot={Math.PI - 0.6} emotion="coragem" pose={{ shoulderR: [0.2, -0.1], elbowR: 0.5 }} />,
      };
    }
    case "P12": {
      const hs = h(SAUL_P[0], SAUL_P[1]);
      const off = ease(t * 1.4);
      return {
        pos: lv([0.4, hs + 1.7, 5.4], [0.1, hs + 1.65, 5.5], t), look: [-3.6, hs + 1.2, 5.85], fov: 36, az: 110, world: { armies: false },
        extra: <>
          <Character look={SAUL} position={at(SAUL_P[0], SAUL_P[1], -0.02)} rotation={Math.PI - 0.15} emotion="autoridade" seed={3} pose={{ shoulderR: [0.2 + off * 1.0, -0.1], elbowR: 0.4 - off * 0.3, headYaw: 0.1 }} />
          <Davi p={DS} rot={0.1} emotion="neutro" pose={{ shoulderR: [0.15, -0.1], elbowR: 0.4 }} />
        </>,
      };
    }
    case "P13": {
      const hd = h(DS[0], DS[1]);
      const onAt = T.armorOn() - SHOTS[12].start;
      const fit = 1 + 0.38 * spr(lf, onAt, 16);
      return {
        pos: lv([DS[0] + 0.6, hd + 1.6, DS[1] + 3.0], [DS[0] + 0.45, hd + 1.55, DS[1] + 2.6], ease(t)), look: [DS[0], hd + 1.25, DS[1]], fov: 34, az: 30, world: { armies: false },
        davi: <Davi p={DS} rot={0.1} emotion="surpresa" look={{ ...DAVI_ARMOR, armorFit: fit }} pose={{ shoulderR: [0.1, -0.35 - (fit - 1)], shoulderL: [0.1, 0.35 + (fit - 1)], headTilt: 0.1 }} />,
        extra: <Dust p={at(DS[0], DS[1] + 0.2, 0.02)} t={(lf - onAt - 6) / 22} n={10} spread={0.6} size={0.06} />,
      };
    }
    case "P14": {
      const hd = h(DS[0], DS[1]);
      const offAt = T.armorOff() - SHOTS[13].start;
      const fall = easeIn((lf - offAt + 10) / 12);
      const land = lf - offAt + 10 - 12;
      const bounce = land > 0 ? Math.abs(Math.sin(land * 0.5)) * Math.exp(-land * 0.25) * 0.12 : 0;
      return {
        pos: [DS[0] + 0.9, hd + 1.4, DS[1] + 3.4], look: [DS[0], hd + 0.95, DS[1]], fov: 34, az: 30, world: { armies: false },
        davi: <Davi p={DS} rot={0.1} emotion="coragem" pose={{ headYaw: Math.sin(lf * 0.45) * 0.4 * (1 - t), shoulderR: [0.15, -0.1], elbowR: 0.4 }} />,
        extra: <>
          <group position={[DS[0] + 0.4, lerp(hd + 1.25, hd + 0.12, fall) + bounce, DS[1] + 0.35]} rotation={[fall * 1.3, 0.4, fall * 0.6]}>
            <mesh scale={[1, 1, 0.74]} castShadow><cylinderGeometry args={[0.27, 0.24, 0.48, 8, 2]} /><Metal color="#c4a06a" /></mesh>
          </group>
          <group position={[DS[0] - 0.35, lerp(hd + 1.8, hd + 0.14, easeIn((lf - offAt + 6) / 12)), DS[1] + 0.45]} rotation={[0.3, 0, easeIn((lf - offAt + 6) / 12) * 2]}>
            <mesh castShadow><sphereGeometry args={[0.22, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2]} /><Metal color="#c4a06a" /></mesh>
          </group>
          <Dust p={at(DS[0] + 0.1, DS[1] + 0.4, 0.02)} t={land / 24} n={16} spread={0.9} size={0.07} />
        </>,
      };
    }
    case "P15": {
      const hd = h(DS[0], DS[1]);
      const g = ease(t * 1.3);
      return {
        pos: lv([DS[0] + 1.7, hd + 1.35, DS[1] + 2.5], [DS[0] + 1.45, hd + 1.3, DS[1] + 2.1], ease(t)), look: [DS[0] + 0.15, hd + 1.1, DS[1]], fov: 32, az: 30, world: { armies: false },
        davi: <Davi p={DS} rot={0.1} emotion="coragem" pose={{ shoulderR: [0.15 + g * 0.55, -0.15], elbowR: 0.4 + g * 0.5, propTilt: 0 }} />,
        motes: [DS[0] + 0.2, hd + 1.1, DS[1] + 0.3],
      };
    }
    case "P16": {
      const hk = h(DK[0], DK[1]);
      const pop0 = A("s4", 16, 0) - SHOTS[15].start;
      const stones = [0, 1, 2, 3, 4].map((i) => {
        const tt = (lf - pop0 - i * 4) / 10;
        const base: V3 = [1.75 + i * 0.18, WATER_Y + 0.02, SZ + 0.78 + (i % 2) * 0.1];
        const up = tt > 0 ? Math.sin(cl(tt) * Math.PI) * 0.35 : 0;
        const gone = tt > 1;
        return (
          <group key={i}>
            {!gone && <mesh position={[base[0], base[1] + up, base[2]]} scale={[0.075, 0.045, 0.06]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial flatShading color={["#cfc8b8", "#bdb5a5", "#d8d1c1", "#c2baa9", "#cbc3b2"][i]} roughness={0.35} metalness={0} /></mesh>}
            <Ring p={[base[0], WATER_Y + 0.01, base[2]]} t={tt} r={0.35} face={[-Math.PI / 2, 0, 0]} />
            {tt > 0 && tt < 1.2 && <Glow p={[base[0], base[1] + up + 0.05, base[2]]} s={0.05} o={0.6 * (1 - cl(tt))} />}
          </group>
        );
      });
      return {
        pos: lv([4.6, hk + 2.1, SZ + 4.6], [4.3, hk + 1.9, SZ + 4.2], ease(t)), az: 60, look: [1.75, WATER_Y + 0.45, SZ + 0.95], fov: 34, world: { armies: false },
        davi: <Davi p={DK} rot={Math.PI - 0.25} dy={-0.42} emotion="neutro" pose={{ hipL: 1.35, kneeL: 1.35, hipR: 0.15, kneeR: 1.6, lean: 0.45, shoulderR: [0.95, -0.1], elbowR: 0.25, shoulderL: [0.3, 0.2], elbowL: 0.6, headTilt: 0.35 }} />,
        extra: <>{stones}</>,
        motes: [1.8, WATER_Y + 0.5, SZ + 1.1],
      };
    }
    case "P17": {
      const laugh = Math.sin(lf * 0.7) * 0.06;
      return {
        pos: lv([gx + 1.0, gh + 2.15, gz + 3.2], [gx + 0.85, gh + 2.25, gz + 2.9], t), look: [gx, gh + 2.55, gz], fov: 36, az: 30,
        golias: <Golias emotion="surpresa" pose={{ headTilt: -0.32 + laugh, shoulderR: [1.35, -0.1], elbowR: 0.1, propTilt: -1.2, shoulderL: [0.5, 0.35], elbowL: 1.4 }} />,
      };
    }
    case "P18":
      return {
        pos: lv([7, 15, 9], [8.5, 17.5, 11], ease(t)), look: [D0[0], 0, D0[1] - 0.6], fov: 34,
        davi: <Davi p={D0} rot={Math.PI} emotion="coragem" pose={{ shoulderR: [0.15, -0.1], elbowR: 0.4 }} />,
      };
    case "P19": {
      const hd = h(D0[0], D0[1]);
      return {
        pos: lv([D0[0] + 0.22, hd + 1.72, D0[1] - 1.45], [D0[0] + 0.15, hd + 1.7, D0[1] - 1.0], ease(t)), look: [D0[0], hd + 1.68, D0[1]], fov: 32, az: 165, el: 36,
        davi: <Davi p={D0} rot={Math.PI} emotion="coragem" pose={{ headTilt: -0.04, shoulderR: [0.15, -0.1], elbowR: 0.4 }} />,
        motes: [D0[0], hd + 1.7, D0[1] - 0.5],
      };
    }
    case "P20":
      return {
        pos: lv([D0[0] + 0.9, h(D0[0], D0[1]) + 1.35, D0[1] + 2.6], [D0[0] + 0.8, h(D0[0], D0[1]) + 1.4, D0[1] + 2.3], t), look: [GOL[0], h(GOL[0], GOL[1]) + 1.7, GOL[1]], fov: 36, az: 15, el: 36,
        davi: <Davi p={D0} rot={Math.PI} emotion="coragem" pose={{ shoulderR: [0.15, -0.1], elbowR: 0.4 }} />,
      };
    case "P21": {
      const rt = ease(t);
      const x = lerp(D0[0], D1[0], rt), z = lerp(D0[1], D1[1], rt), hd = h(x, z);
      return {
        pos: [x + 3.4, hd + 1.0, z + 0.6], look: [x, hd + 0.9, z - 0.2], fov: 36, az: 120,
        davi: <Davi p={[x, z]} rot={Math.PI} emotion="coragem" pose={{ ...walk(lf * 0.75, 0.75), lean: 0.2 }} />,
        extra: <>{[0, 1, 2, 3].map((k) => <Dust key={k} p={at(lerp(D0[0], D1[0], cl((k * 12) / d)), lerp(D0[1], D1[1], cl((k * 12) / d)), 0.02)} t={(lf - k * 12) / 18} n={7} spread={0.35} size={0.05} />)}</>,
      };
    }
    case "P22": {
      const hd = h(D1[0], D1[1]);
      const c: V3 = [D1[0] - 0.05, hd + 2.25, D1[1]];
      const ang = lf * 0.85;
      const sp = (k: number): V3 => [c[0] + Math.cos(ang - k * 0.22) * 0.38, c[1] + Math.sin(ang - k * 0.22) * 0.06, c[2] + Math.sin(ang - k * 0.22) * 0.38];
      return {
        pos: [D1[0] + 1.4, hd + 1.0, D1[1] - 1.9], look: [D1[0], hd + 1.95, D1[1]], fov: 40, az: 200,
        davi: <Davi p={D1} rot={Math.PI} emotion="coragem" pose={{ shoulderR: [2.9, 0.15], elbowR: 0.2, shoulderL: [0.6, 0.2], elbowL: 0.5, hipL: 0.35, hipR: -0.2, headTilt: -0.1 }} look={{ ...DAVI, prop: "funda" }} />,
        extra: <Stone p={sp(0)} trail={Array.from({ length: 9 }, (_, k) => sp(k + 1))} />,
      };
    }
    case "P23": {
      const hd = h(D1[0], D1[1]);
      const st = cl(t * 0.85);
      const from: V3 = [D1[0], hd + 2.1, D1[1] - 0.25];
      const to: V3 = [D1[0] + 0.5, hd + 1.95, D1[1] - 1.05];
      const sp = (k: number) => lv(from, to, cl(st - k * 0.025));
      return {
        pos: [D1[0] + 0.6, hd + 1.95, D1[1] - 1.25], look: [D1[0], hd + 1.75, D1[1]], fov: 40, az: 200,
        davi: <Davi p={D1} rot={Math.PI} emotion="coragem" pose={{ shoulderR: [1.7, 0], elbowR: 0.05, shoulderL: [0.3, 0.2], hipL: 0.45, kneeL: 0.2, hipR: -0.3, lean: 0.25 }} look={{ ...DAVI, prop: "funda" }} />,
        extra: <Stone p={sp(0)} trail={Array.from({ length: 12 }, (_, k) => sp(k + 1))} />,
        motes: [D1[0], hd + 1.9, D1[1] - 1.2],
      };
    }
    case "P24": {
      const head: V3 = [gx, gh + 2.82, gz + 0.22];
      const hit = 3;
      const sp = (k: number) => lv([gx + 0.25, gh + 2.85, gz + 1.6], head, cl((lf - k) / hit));
      return {
        pos: [gx + 0.45, gh + 2.95, gz + 2.2], look: [gx, gh + 2.75, gz], fov: 34, az: 30,
        golias: <Golias emotion={lf > hit ? "surpresa" : "raiva"} pose={{ headTilt: lf > hit ? -0.35 * spr(lf, hit, 10) : 0, shoulderR: [0.6, -0.15], elbowR: 0.3, shoulderL: [0.3, 0.25] }} />,
        extra: <>
          {lf <= hit && <Stone p={sp(0)} trail={[sp(1), sp(2), sp(3)]} />}
          <Ring p={head} t={(lf - hit) / 14} r={1.4} />
          {lf > hit && lf < hit + 8 && <Glow p={head} s={0.25 * (1 - (lf - hit) / 8)} color="#fff6dc" />}
        </>,
      };
    }
    case "P25": {
      const fs = T.fallStart() - SHOTS[24].start, fe = T.fallEnd() - SHOTS[24].start;
      const fl = easeIn((lf - fs) / (fe - fs));
      return {
        pos: lv([gx + 5.0, gh + 1.9, gz + 2.0], [gx + 5.4, gh + 2.2, gz + 2.3], t), look: [gx, gh + 0.9, gz + 1.0], fov: 36,
        golias: <Golias fall={fl} emotion="surpresa" pose={{ headTilt: -0.3, shoulderR: [0.4 + fl * 1.5, -0.3], elbowR: 0.2, shoulderL: [0.4 + fl * 1.5, 0.3], elbowL: 0.2 }} />,
        extra: <Dust p={at(gx, gz + 1.6, 0.02)} t={(lf - fe) / 30} n={26} spread={2.0} size={0.16} />,
      };
    }
    case "P26":
      return {
        pos: lv([8.5, 5.5, -2.5], [8.0, 5.2, -2.0], t), look: [0.5, 1.6, 3.0], fov: 38, az: 30, world: { cheer: cl(t * 1.4), flee: cl(t * 1.2) },
        golias: <Golias fall={1} emotion="neutro" />,
        davi: <Davi p={[1.9, -0.9]} rot={-Math.PI / 2} emotion="coragem" />,
      };
    case "P27": {
      const hd = h(1.9, -0.9);
      return {
        pos: lv([4.2, hd + 1.2, 0.9], [6.2, hd + 6.5, 3.8], ease(t)), look: [1.4, hd + 0.6, -1.6], fov: 34, world: { cheer: 1, flee: 1 },
        golias: <Golias fall={1} emotion="neutro" />,
        davi: <Davi p={[1.9, -0.9]} rot={-Math.PI / 2} emotion="coragem" pose={{ shoulderR: [0.15, -0.2], elbowR: 0.2, shoulderL: [0.15, 0.2] }} look={{ ...DAVI, prop: "none" }} />,
        motes: [1.9, hd + 1.2, -0.9],
      };
    }
    default: // P28
      return {
        pos: lv([9, 5, 8.5], [30, 15.5, 28], ease(t)), look: [0, -0.6, 0], fov: 34, world: { cheer: 1, flee: 1 },
        golias: <Golias fall={1} emotion="neutro" />,
        davi: <Davi p={[1.9, -0.9]} rot={-Math.PI / 2} emotion="coragem" look={{ ...DAVI, prop: "none" }} />,
      };
  }
};

/** Canvas 3D do vídeo inteiro (um plano por vez). */
export const ShotsCanvas: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const s = shotAt(frame);
  const pl = plan(s.id, s.lf, s.d, s.t, frame);
  const golias = pl.golias === undefined ? <Golias /> : pl.golias;
  const camDir: [number, number] = [pl.pos[0] - pl.look[0], pl.pos[2] - pl.look[2]];
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true }} camera={{ fov: 34, near: 0.05, far: 300, position: pl.pos }}>
        <CamRig pos={pl.pos} look={pl.look} fov={pl.fov ?? 34} />
        <Atmosphere color={P.bg} zenith={P.zenith} mid={P.mid} density={0.006} />
        <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} rimIntensity={0.95} elevationDeg={pl.el ?? 38} azimuthDeg={pl.az ?? 35} extent={R + 3} camDir={camDir} />
        <ElahWorld armies={pl.world?.armies ?? true} cheer={pl.world?.cheer ?? 0} flee={pl.world?.flee ?? 0} />
        {golias}
        {pl.davi ?? null}
        {pl.extra ?? null}
        {pl.motes ? <Motes c={pl.motes} /> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ 2D por plano */
const GOLD = "#f0b040";
const Big: React.FC<{ lines: [string, string][]; top: number; o: number; s?: number; size?: number }> = ({ lines, top, o, s = 1, size = 92 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", opacity: o, transform: `scale(${s})`, fontFamily: "Montserrat, Inter, sans-serif" }}>
    {lines.map(([t, c], i) => (
      <div key={i} style={{ fontSize: size, fontWeight: 900, color: c, lineHeight: 1.05, letterSpacing: 1, WebkitTextStroke: "10px #1a0f08", paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>{t}</div>
    ))}
  </div>
);

export const ShotOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const s = shotAt(frame);
  const inO = (k = 6) => interpolate(s.lf, [0, k], [0, 1], { extrapolateRight: "clamp" }) * interpolate(s.lf, [s.d - 5, s.d], [1, 0], { extrapolateLeft: "clamp" });
  const pop = 0.85 + 0.15 * spr(s.lf, 0, 12);
  const els: React.ReactNode[] = [];
  if (s.id === "P2") {
    const day = Math.max(1, Math.round(lerp(1, 40, ease(s.t))));
    els.push(<Big key="d" top={920} o={inO()} s={pop} size={120} lines={[["DIA", "#fff4dc"], [String(day), GOLD]]} />);
  }
  if (s.id === "P3") {
    // a sombra do gigante cresce sobre os israelitas
    els.push(<AbsoluteFill key="sh" style={{ background: `linear-gradient(180deg, rgba(20,10,6,${0.75 * ease(s.t)}) 0%, rgba(20,10,6,${0.6 * ease(s.t)}) ${lerp(0, 70, ease(s.t))}%, rgba(20,10,6,0) ${lerp(10, 95, ease(s.t))}%)` }} />);
  }
  if (s.id === "P6") els.push(<Big key="r" top={300} o={inO()} s={pop} size={84} lines={[["≈ 2,9 M", GOLD], ["(TEXTO HEBRAICO)", "#fff4dc"]]} />);
  if (s.id === "P8") els.push(<Big key="k" top={300} o={inO()} s={pop} size={84} lines={[["ARMADURA", "#fff4dc"], ["≈ 57 KG", GOLD]]} />);
  if (s.id === "P10") els.push(<Big key="dv" top={300} o={inO()} s={pop} size={76} lines={[["DAVI", GOLD], ["JOVEM PASTOR", "#fff4dc"]]} />);
  if (s.id === "P16") {
    const pop0 = A("s4", 16, 0) - s.start;
    const n = Math.max(0, Math.min(5, Math.floor((s.lf - pop0) / 4) + 1));
    if (n > 0) els.push(<Big key="p" top={300} o={inO()} size={96} lines={[[`${n}`, GOLD], ["PEDRAS LISAS", "#fff4dc"]]} />);
  }
  if (s.id === "P20") {
    const g = ease(s.t * 1.5);
    els.push(
      <AbsoluteFill key="rays" style={{ opacity: 0.55 * g, mixBlendMode: "screen", background: "repeating-conic-gradient(from 160deg at 50% 18%, rgba(255,214,140,0.55) 0deg 4deg, rgba(255,214,140,0) 4deg 11deg)", maskImage: "radial-gradient(circle at 50% 18%, black 0%, transparent 75%)", WebkitMaskImage: "radial-gradient(circle at 50% 18%, black 0%, transparent 75%)" }} />,
      <Big key="q" top={1020} o={inO(8)} s={pop} size={64} lines={[["“EU VOU EM NOME", "#fff4dc"], ["DO SENHOR”", GOLD], ["1 SAMUEL 17:45", "#f3e2c0"]]} />,
    );
  }
  if (s.id === "P24") {
    const fl = interpolate(s.lf, [3, 5, 14], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    els.push(<AbsoluteFill key="fl" style={{ background: "#fff8e6", opacity: fl }} />);
  }
  if (s.id === "P23") els.push(<AbsoluteFill key="vg" style={{ background: "radial-gradient(circle at 50% 45%, transparent 35%, rgba(10,5,2,0.55) 100%)" }} />);
  if (s.id === "P28") els.push(<Big key="end" top={300} o={inO(10)} s={pop} size={72} lines={[["LEIA NA BÍBLIA", "#fff4dc"], ["1 SAMUEL 17", GOLD]]} />);
  // flash curto em cortes de impacto (linguagem das referências)
  if (["P5", "P21", "P25"].includes(s.id)) {
    const fl = interpolate(s.lf, [0, 4], [0.55, 0], { extrapolateRight: "clamp" });
    els.push(<AbsoluteFill key="cut" style={{ background: "#fff2d6", opacity: fl }} />);
  }
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{els}</AbsoluteFill>;
};

/** Tremor de câmera por plano (somado ao ScreenFx de scenes.ts). */
export const useShake = () => {
  const frame = useCurrentFrame();
  const s = shotAt(frame);
  let amp = 0;
  const hit = (lf0: number, a: number, len = 14) => { const k = (s.lf - lf0) / len; if (k >= 0 && k < 1) amp = Math.max(amp, a * (1 - k)); };
  if (s.id === "P3") amp = 3 * ease(s.t);
  if (s.id === "P5") hit(f(VO_START.s2 + (voWords("s2")[1]?.start ?? 0)) - s.start, 16);
  if (s.id === "P14") hit(T.armorOff() - s.start + 2, 9);
  if (s.id === "P25") hit(T.fallEnd() - s.start, 22, 20);
  return amp > 0 ? `translate(${Math.sin(frame * 2.1) * amp}px, ${Math.cos(frame * 2.7) * amp}px)` : "none";
};

export { SAUL_P, h as heightAt };
