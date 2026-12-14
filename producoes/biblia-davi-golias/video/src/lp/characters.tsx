/**
 * characters.tsx — personagens Low-Poly expressivos, 100% procedurais (zero assets).
 * Depende de ./lowpoly (facet, rng). Altura ~1,75 u3d em scale 1, pés em y = 0.
 *
 * Regras embutidas (SKILL.md §4):
 *  - rosto: nariz facetado (pirâmide), sobrancelhas em caixa giradas pela emoção, olhos/fendas escuros;
 *  - membros em 2 seções (braço+antebraço, coxa+canela) com articulação icosaédrica (ombro, cotovelo, joelho);
 *  - túnica com cintura marcada (cinto em relevo) e barra mais larga; capa com VOLUME, borda contrastante
 *    e ondulações verticais; barba/cabelo/turbante/elmo/coroa feitos de vários blocos facetados;
 *  - orgânico fosco (0,80–0,92) × metal/joia (roughness 0,25–0,38, metalness 0,75–0,88 + envMap procedural);
 *  - anti-clone: `crowdVariant(i)`; respiração e capa por useCurrentFrame() (determinístico).
 */
import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  BoxGeometry, ConeGeometry, DodecahedronGeometry, IcosahedronGeometry, LatheGeometry, PMREMGenerator, Texture, Vector2,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { facet, rng } from "./lowpoly";

/* ------------------------------------------------------------------ materiais */

/**
 * Reflexo procedural para metais (RoomEnvironment do próprio three → PMREM). Sem isso, metalness 0,8
 * renderiza quase PRETO: metal só "acende" refletindo um ambiente. Zero arquivos externos.
 */
let envCache: Texture | null = null;
export const useMetalEnv = () => {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    if (envCache) return envCache;
    const pm = new PMREMGenerator(gl);
    envCache = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return envCache;
  }, [gl]);
};

export const Organic: React.FC<{ color: string; roughness?: number; emissive?: string; emissiveIntensity?: number }> = ({ color, roughness = 0.86, emissive, emissiveIntensity = 0 }) => (
  <meshStandardMaterial flatShading color={color} roughness={Math.min(0.92, Math.max(0.8, roughness))} metalness={0} emissive={emissive ?? "#000000"} emissiveIntensity={emissiveIntensity} />
);

export const Metal: React.FC<{ color: string; roughness?: number; metalness?: number }> = ({ color, roughness = 0.34, metalness = 0.8 }) => {
  const env = useMetalEnv();
  return (
    <meshStandardMaterial flatShading color={color} envMap={env} envMapIntensity={0.65}
      roughness={Math.min(0.38, Math.max(0.25, roughness))} metalness={Math.min(0.88, Math.max(0.75, metalness))} />
  );
};

const EyeMat: React.FC = () => <meshStandardMaterial color="#1c1410" roughness={0.2} metalness={0} />;

/* ------------------------------------------------------------------ tipos */

export type Emotion = "neutro" | "coragem" | "medo" | "tristeza" | "surpresa" | "autoridade" | "raiva";
export type Headwear = "none" | "turbante" | "elmo" | "coroa" | "lenco";
export type Prop = "none" | "cajado" | "lanca" | "espada" | "funda";

export type Look = {
  skin: string;
  tunic: string;
  tunicDark?: string; // barra/sombra da túnica
  belt: string;
  sleeve?: string; // manga (padrão = túnica)
  legs?: string; // canela (padrão = pele)
  hair?: string;
  hairStyle?: "curto" | "cacheado" | "longo" | "careca";
  beard?: "none" | "curta" | "longa" | "cheia";
  headwear?: Headwear;
  headwearColor?: string;
  cloak?: string; // capa (undefined = sem capa)
  cloakTrim?: string; // borda contrastante
  armor?: string; // peitoral + ombreiras de metal
  scales?: boolean; // escamas de metal sobre o peitoral (couraça de escamas)
  armorFit?: number; // 1 = sob medida; >1 = armadura/elmo GRANDES demais (sobram e o elmo cai nos olhos)
  shield?: string; // escudo no braço esquerdo (metal)
  prop?: Prop;
  propColor?: string;
  build?: number; // largura (0,9 magro – 1,25 robusto)
  height?: number; // multiplicador de altura do corpo
};

export type Pose = {
  /** ombro: [frente/trás (x), abrir (z)] em rad — esquerdo e direito */
  shoulderL?: [number, number];
  shoulderR?: [number, number];
  elbowL?: number; // dobra do cotovelo (rad, >0 dobra para frente)
  elbowR?: number;
  hipL?: number; // perna para frente (+) / trás (−)
  hipR?: number;
  kneeL?: number; // dobra do joelho (≥ 0)
  kneeR?: number;
  headYaw?: number;
  headTilt?: number;
  lean?: number; // inclinação do tronco para frente
  propTilt?: number; // inclinação extra da arma/cajado
};

/* ------------------------------------------------------------------ cabeça e rosto */

const BROWS: Record<Emotion, { rot: number; y: number }> = {
  // rot = rotação z da sobrancelha ESQUERDA (a direita é espelhada); >0 sobe a ponta de dentro
  neutro: { rot: 0, y: 0 },
  coragem: { rot: -0.32, y: -0.004 }, // pontas de dentro para baixo = tensão/determinação
  raiva: { rot: -0.5, y: -0.008 },
  medo: { rot: 0.38, y: 0.01 }, // pontas de dentro para cima
  tristeza: { rot: 0.3, y: 0 },
  surpresa: { rot: 0.1, y: 0.024 }, // arqueadas e altas
  autoridade: { rot: -0.12, y: 0.012 }, // altas e levemente fechadas
};

const Head: React.FC<{ look: Look; emotion: Emotion; seed: number }> = ({ look, emotion, seed }) => {
  const fit = look.armorFit ?? 1;
  const skull = useMemo(() => facet(new IcosahedronGeometry(0.17, 2), seed, 0.025), [seed]);
  const nose = useMemo(() => new ConeGeometry(0.032, 0.075, 4, 1), []);
  const hairBlobs = useMemo(() => {
    const r = rng(seed + 3);
    const st = look.hairStyle ?? "curto";
    if (st === "careca") return [];
    if (st === "cacheado") {
      // touca de cachos colada no crânio (distribuição esférica no topo/trás), sem "orelhas" laterais
      const out: { geo: any; p: [number, number, number]; s: number }[] = [];
      let k = 0;
      for (const [pol, cnt] of [[0.15, 1], [0.55, 7], [0.95, 9], [1.3, 8]] as const) {
        for (let j = 0; j < cnt; j++) {
          const az = (j / cnt) * Math.PI * 2 + pol * 1.7;
          const p: [number, number, number] = [Math.sin(pol) * Math.sin(az) * 0.158, 0.02 + Math.cos(pol) * 0.158, Math.sin(pol) * Math.cos(az) * 0.15 - 0.012];
          if (p[2] > 0.05 && p[1] < 0.115) continue; // testa e rosto livres
          out.push({ geo: facet(new DodecahedronGeometry(1, 0), seed * 5 + k++, 0.15), p, s: 0.052 + r() * 0.014 });
        }
      }
      return out;
    }
    const n = st === "longo" ? 7 : 5;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const back = st === "longo" && i % 2 === 0;
      return {
        geo: facet(new DodecahedronGeometry(1, 0), seed * 5 + i, 0.15),
        p: [Math.cos(a) * 0.12, 0.09 + r() * 0.04 - (back ? 0.12 : 0), Math.sin(a) * 0.1 - 0.03 - (back ? 0.04 : 0)] as [number, number, number],
        s: 0.085 + r() * 0.025,
      };
    }).filter((b) => b.p[2] < 0.08 || b.p[1] > 0.13); // não cobre o rosto
  }, [seed, look.hairStyle]);
  const beardBlocks = useMemo(() => {
    const kind = look.beard ?? "none";
    if (kind === "none") return [];
    const len = kind === "curta" ? 0.05 : kind === "longa" ? 0.13 : 0.09;
    const r = rng(seed + 9);
    const spots: [number, number, number][] = [[0, -0.12 - len * 0.4, 0.1], [-0.08, -0.08, 0.1], [0.08, -0.08, 0.1], [-0.12, -0.02, 0.06], [0.12, -0.02, 0.06]];
    if (kind !== "curta") spots.push([0, -0.16 - len * 0.6, 0.08]);
    return spots.map((p, i) => ({ geo: facet(new DodecahedronGeometry(1, 0), seed * 11 + i, 0.18), p, s: (i === 0 ? 0.07 + len * 0.3 : 0.055) * (0.9 + r() * 0.2) }));
  }, [seed, look.beard]);
  const b = BROWS[emotion];
  const eyeSlit = emotion === "raiva" || emotion === "coragem";
  const eyeOpen = emotion === "surpresa" || emotion === "medo";
  const mouthOpen = emotion === "surpresa" || emotion === "medo";
  const hw = look.headwear ?? "none";
  const hc = look.headwearColor ?? "#c9b07a";
  return (
    <group>
      <mesh geometry={skull} scale={[1, 1.1, 1]} castShadow receiveShadow><Organic color={look.skin} /></mesh>
      {/* orelhas */}
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.168, 0, -0.01]} scale={[0.02, 0.04, 0.03]}><icosahedronGeometry args={[1, 0]} /><Organic color={look.skin} /></mesh>)}
      {/* nariz facetado (pirâmide apontando para a frente) */}
      <mesh geometry={nose} position={[0, -0.005, 0.172]} rotation={[Math.PI / 2, Math.PI / 4, 0]} castShadow><Organic color={look.skin} /></mesh>
      {/* olhos: pontos ou fendas escuras */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.062, 0.035, 0.152]} scale={eyeSlit ? [0.026, 0.007, 0.01] : eyeOpen ? [0.02, 0.026, 0.01] : [0.018, 0.02, 0.01]}>
          <icosahedronGeometry args={[1, 1]} /><EyeMat />
        </mesh>
      ))}
      {/* sobrancelhas em caixa, giradas pela emoção */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.064, 0.085 + b.y, 0.15]} rotation={[0.2, 0, -sx * b.rot]} castShadow>
          <boxGeometry args={[0.07, 0.016, 0.022]} /><Organic color={look.hair ?? "#2a1a12"} />
        </mesh>
      ))}
      {/* boca */}
      {(look.beard ?? "none") === "none" || look.beard === "curta" ? (
        <mesh position={[0, -0.075, 0.152]} scale={mouthOpen ? [0.028, 0.022, 0.01] : [0.04, 0.008, 0.01]}><icosahedronGeometry args={[1, 0]} /><EyeMat /></mesh>
      ) : null}
      {/* cabelo em blocos */}
      {hw !== "elmo" && hw !== "turbante" && hairBlobs.map((h, i) => <mesh key={i} geometry={h.geo} position={h.p} scale={h.s} castShadow><Organic color={look.hair ?? "#2a1a12"} /></mesh>)}
      {/* barba em blocos sobrepostos */}
      {beardBlocks.map((bb, i) => <mesh key={i} geometry={bb.geo} position={bb.p} scale={[bb.s * 1.2, bb.s, bb.s * 0.8]} castShadow><Organic color={look.hair ?? "#2a1a12"} /></mesh>)}
      {hw === "turbante" && (
        <group position={[0, 0.1, -0.01]}>
          {[0, 1, 2].map((i) => <mesh key={i} position={[0, i * 0.045, 0]} rotation={[Math.PI / 2 + (i - 1) * 0.12, 0, 0]} scale={1 - i * 0.12} castShadow><torusGeometry args={[0.15, 0.045, 4, 9]} /><Organic color={hc} /></mesh>)}
          <mesh position={[0, 0.07, 0]} scale={[1, 0.7, 1]} castShadow><icosahedronGeometry args={[0.14, 1]} /><Organic color={hc} /></mesh>
        </group>
      )}
      {hw === "lenco" && (
        <group>
          <mesh position={[0, 0.11, -0.05]} scale={[1.1, 0.8, 1.05]} castShadow><icosahedronGeometry args={[0.17, 1]} /><Organic color={hc} /></mesh>
          <mesh position={[0, -0.08, -0.1]} rotation={[0.2, 0, 0]} castShadow><boxGeometry args={[0.3, 0.26, 0.05]} /><Organic color={hc} /></mesh>
          <mesh position={[0, 0.135, 0.09]} rotation={[0.45, 0, 0]} castShadow><boxGeometry args={[0.32, 0.035, 0.03]} /><Organic color="#7a5a3a" /></mesh>
        </group>
      )}
      {hw === "elmo" && (
        <group scale={fit} position={[0, -(fit - 1) * 0.28, 0]}>
          <mesh position={[0, 0.06, 0]} scale={[1.12, 0.95, 1.12]} castShadow><sphereGeometry args={[0.17, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2]} /><Metal color={hc} /></mesh>
          <mesh position={[0, 0.06, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.03, 10, 1, true]} /><Metal color={hc} roughness={0.36} /></mesh>
          {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.16, -0.04, 0.05]} rotation={[0, sx * 0.4, 0]} castShadow><boxGeometry args={[0.025, 0.14, 0.1]} /><Metal color={hc} /></mesh>)}
          {/* crista em blocos */}
          {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.25 - i * 0.01, 0.09 - i * 0.07]} rotation={[0.3 * i, 0, 0]} castShadow><boxGeometry args={[0.04, 0.08, 0.07]} /><Organic color="#8a2a2a" /></mesh>)}
        </group>
      )}
      {hw === "coroa" && (
        <group position={[0, 0.15, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.165, 0.16, 0.06, 8, 1, true]} /><Metal color={hc} roughness={0.28} /></mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <mesh key={i} position={[Math.sin(a) * 0.162, 0.06, Math.cos(a) * 0.162]} castShadow><coneGeometry args={[0.025, 0.07, 4]} /><Metal color={hc} roughness={0.28} /></mesh>;
          })}
          <mesh position={[0, 0.005, 0.166]} scale={[0.02, 0.024, 0.012]}><octahedronGeometry args={[1, 0]} /><meshStandardMaterial flatShading color="#b8263a" roughness={0.2} metalness={0.3} emissive="#5a0a14" emissiveIntensity={0.4} /></mesh>
        </group>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ corpo */

const Joint: React.FC<{ r: number; color: string; metal?: boolean }> = ({ r, color, metal }) => (
  <mesh castShadow><icosahedronGeometry args={[r, 1]} />{metal ? <Metal color={color} /> : <Organic color={color} />}</mesh>
);

/** Segmento de membro: prisma facetado (6 lados) que "pendura" para −Y a partir da articulação. */
const Segment: React.FC<{ len: number; r0: number; r1: number; color: string; metal?: boolean }> = ({ len, r0, r1, color, metal }) => (
  <mesh position={[0, -len / 2, 0]} castShadow receiveShadow>
    <cylinderGeometry args={[r0, r1, len, 6, 1]} />
    {metal ? <Metal color={color} /> : <Organic color={color} />}
  </mesh>
);

const PropMesh: React.FC<{ prop: Prop; color?: string; tilt: number }> = ({ prop, color, tilt }) => {
  if (prop === "none") return null;
  const wood = color ?? "#7a5536";
  if (prop === "cajado")
    return (
      <group rotation={[tilt, 0, 0]}>
        <mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.018, 0.022, 1.6, 5]} /><Organic color={wood} /></mesh>
        <mesh position={[0, 1.08, 0.06]} rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.07, 0.018, 4, 8, Math.PI]} /><Organic color={wood} /></mesh>
      </group>
    );
  if (prop === "lanca")
    return (
      <group rotation={[tilt, 0, 0]}>
        <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.02, 0.024, 2.2, 5]} /><Organic color={wood} /></mesh>
        <mesh position={[0, 1.55, 0]} castShadow><coneGeometry args={[0.045, 0.22, 4]} /><Metal color="#c8cdd2" /></mesh>
      </group>
    );
  if (prop === "espada")
    return (
      <group rotation={[tilt - Math.PI / 2, 0, 0]} position={[0, 0, 0.04]}>
        <mesh position={[0, 0.42, 0]} castShadow><boxGeometry args={[0.05, 0.7, 0.012]} /><Metal color="#d0d5da" /></mesh>
        <mesh position={[0, 0.06, 0]} castShadow><boxGeometry args={[0.18, 0.03, 0.04]} /><Metal color="#c9a24a" /></mesh>
        <mesh position={[0, -0.02, 0]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.12, 5]} /><Organic color="#4a2e1e" /></mesh>
      </group>
    );
  // funda: cordas + bolsa
  return (
    <group rotation={[tilt, 0, 0]}>
      <mesh position={[0, -0.22, 0]} castShadow><cylinderGeometry args={[0.006, 0.006, 0.44, 3]} /><Organic color="#a08060" /></mesh>
      <mesh position={[0, -0.46, 0]} scale={[0.05, 0.035, 0.03]} castShadow><icosahedronGeometry args={[1, 0]} /><Organic color="#7a5a3a" /></mesh>
    </group>
  );
};

/** Capa com VOLUME (caixa fina subdividida), ondulações verticais em sin e borda contrastante. */
const Cloak: React.FC<{ color: string; trim: string; sway: number; w: number }> = ({ color, trim, sway, w }) => {
  const make = (width: number, height: number, depth: number) => {
    const g = new BoxGeometry(width, height, depth, 10, 6, 1).toNonIndexed();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const down = (height / 2 - y) / height; // 0 ombro → 1 barra
      const fold = Math.sin(x * 26) * 0.018 * (0.3 + down); // dobras verticais
      const wrap = -(x * x) * 1.1; // envolve as costas
      const flare = 1 + down * 0.35; // abre embaixo
      pos.setXYZ(i, x * flare, y, z + fold + wrap * (1 - down * 0.4));
    }
    g.computeVertexNormals();
    return g;
  };
  const geo = useMemo(() => make(0.46 * w, 1.05, 0.022), [w]);
  const border = useMemo(() => make(0.49 * w, 1.1, 0.018), [w]);
  return (
    <group position={[0, 1.4, -0.12]} rotation={[0.08 + sway, 0, 0]}>
      <mesh geometry={geo} position={[0, -0.52, 0]} castShadow receiveShadow><Organic color={color} /></mesh>
      <mesh geometry={border} position={[0, -0.545, -0.008]} castShadow><Organic color={trim} /></mesh>
    </group>
  );
};

/**
 * Personagem completo. `seed` muda só detalhes facetados (cabelo, barba, crânio).
 */
export const Character: React.FC<{ look: Look; pose?: Pose; emotion?: Emotion; seed?: number; position?: [number, number, number]; rotation?: number; scale?: number; breathe?: boolean }> = ({
  look, pose = {}, emotion = "neutro", seed = 1, position = [0, 0, 0], rotation = 0, scale = 1, breathe = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + seed * 0.37;
  const breath = breathe ? Math.sin(t * 2.1) * 0.006 : 0;
  const bw = look.build ?? 1;
  const bh = look.height ?? 1;
  const sleeve = look.sleeve ?? look.tunic;
  const shin = look.legs ?? look.skin;
  const tunicDark = look.tunicDark ?? look.tunic;
  const tunic = useMemo(() => {
    // perfil (raio, y): barra larga → coxa → cintura → peito → ombro
    const pts = [[0.25, 0.5], [0.22, 0.66], [0.185, 0.86], [0.17, 0.95], [0.2, 1.17], [0.205, 1.32], [0.15, 1.44], [0.06, 1.47]].map(([r, y]) => new Vector2(r * bw, y));
    const g = new LatheGeometry(pts, 8).toNonIndexed();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < 0.62) { // barra com ondulação
        const a = Math.atan2(pos.getZ(i), pos.getX(i));
        const k = 1 + Math.sin(a * 6 + seed) * 0.05 * (0.62 - y) * 8;
        pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
      }
      pos.setZ(i, pos.getZ(i) * 0.72); // tronco achatado em profundidade
    }
    g.computeVertexNormals();
    return g;
  }, [bw, seed]);
  const p = pose;
  const shL = p.shoulderL ?? [0.05, 0.12], shR = p.shoulderR ?? [0.05, -0.12];
  const armMetal = !!look.armor;
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {/* pernas: coxa + canela com joelho */}
      {([[-1, p.hipL ?? 0, p.kneeL ?? 0], [1, p.hipR ?? 0, p.kneeR ?? 0]] as const).map(([sx, hip, knee]) => (
        <group key={sx} position={[sx * 0.09 * bw, 0.9 * bh, 0]} rotation={[-hip, 0, 0]}>
          <Segment len={0.42 * bh} r0={0.07 * bw} r1={0.055 * bw} color={tunicDark} />
          <group position={[0, -0.42 * bh, 0]} rotation={[knee, 0, 0]}>
            <Joint r={0.058 * bw} color={shin} />
            <Segment len={0.42 * bh} r0={0.052 * bw} r1={0.04 * bw} color={shin} />
            <mesh position={[0, -0.44 * bh, 0.05]} castShadow><boxGeometry args={[0.09 * bw, 0.05, 0.2]} /><Organic color="#5a3a26" /></mesh>
          </group>
        </group>
      ))}
      {/* tronco (respira) */}
      <group position={[0, breath, 0]} rotation={[p.lean ?? 0, 0, 0]}>
        <group position={[0, 0, 0]} scale={[1, 1 + breath * 2, 1]}>
          <mesh geometry={tunic} castShadow receiveShadow><Organic color={look.tunic} /></mesh>
          {/* cinto em relevo */}
          <mesh position={[0, 0.94, 0]} scale={[1, 1, 0.74]} castShadow><cylinderGeometry args={[0.182 * bw, 0.186 * bw, 0.06, 8, 1]} /><Organic color={look.belt} /></mesh>
          <mesh position={[0, 0.94, 0.135]} castShadow><boxGeometry args={[0.06, 0.07, 0.02]} /><Metal color="#b8954a" /></mesh>
          {look.armor && (
            <group scale={look.armorFit ?? 1} position={[0, -((look.armorFit ?? 1) - 1) * 1.05, 0]}>
              <mesh position={[0, 1.18, 0.005]} scale={[1, 1, 0.74]} castShadow><cylinderGeometry args={[0.215 * bw, 0.19 * bw, 0.38, 8, 2]} /><Metal color={look.armor} /></mesh>
              {look.scales && Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 }, (_, k) => {
                const a = -1.25 + (k + (row % 2) * 0.5) * (2.5 / 9);
                const y = 1.04 + row * 0.07;
                const rr = (0.222 - row * 0.002) * bw;
                return <mesh key={`${row}-${k}`} position={[Math.sin(a) * rr, y, Math.cos(a) * rr * 0.74]} rotation={[0.35, a, 0]} scale={[0.034 * bw, 0.04, 0.012]} castShadow><octahedronGeometry args={[1, 0]} /><Metal color={look.armor as string} roughness={0.3} /></mesh>;
              }))}
              {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.22 * bw, 1.4, 0]} rotation={[0, 0, sx * -0.5]} scale={[1, 0.6, 1]} castShadow><icosahedronGeometry args={[0.095 * bw, 0]} /><Metal color={look.armor as string} /></mesh>)}
            </group>
          )}
        </group>
        {look.cloak && <Cloak color={look.cloak} trim={look.cloakTrim ?? "#c9a24a"} w={bw} sway={Math.sin(t * 1.3) * 0.03} />}
        {/* pescoço + cabeça */}
        <mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.055, 0.065, 0.1, 6]} /><Organic color={look.skin} /></mesh>
        <group position={[0, 1.66, 0.01]} rotation={[p.headTilt ?? 0, p.headYaw ?? 0, 0]}>
          <Head look={look} emotion={emotion} seed={seed} />
        </group>
        {/* braços: ombro → braço → cotovelo → antebraço → mão */}
        {([[-1, shL, p.elbowL ?? 0.15], [1, shR, p.elbowR ?? 0.15]] as const).map(([sx, sh, elbow]) => (
          <group key={sx} position={[sx * 0.23 * bw, 1.4, 0]} rotation={[-sh[0], 0, sh[1]]}>
            <Joint r={0.058 * bw} color={armMetal ? (look.armor as string) : sleeve} metal={armMetal} />
            <Segment len={0.3} r0={0.06 * bw} r1={0.05 * bw} color={sleeve} />
            <group position={[0, -0.3, 0]} rotation={[-elbow, 0, 0]}>
              <Joint r={0.05 * bw} color={look.skin} />
              <Segment len={0.27} r0={0.045 * bw} r1={0.038 * bw} color={look.skin} />
              <group position={[0, -0.31, 0]}>
                <mesh castShadow scale={[1, 1.2, 0.8]}><icosahedronGeometry args={[0.048 * bw, 0]} /><Organic color={look.skin} /></mesh>
                {sx === 1 && <PropMesh prop={look.prop ?? "none"} color={look.propColor} tilt={(p.propTilt ?? 0) + elbow + sh[0]} />}
                {sx === -1 && look.shield && (
                  <group position={[-0.07, 0.12, 0.02]} rotation={[0, -Math.PI / 2 + 0.25, 0]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.27, 0.27, 0.035, 10]} /><Metal color={look.shield} /></mesh>
                    <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, 0.04, 8]} /><Metal color="#d8c07a" roughness={0.26} /></mesh>
                  </group>
                )}
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ anti-clone */

/**
 * Variação determinística para grupos (soldados, multidão): escala 0,95–1,05, cabeça, braços e
 * inclinação da arma diferentes por índice. Combine com cores levemente variadas no `look`.
 */
export const crowdVariant = (i: number): { scale: number; pose: Pose; rotation: number } => {
  const r = rng(1000 + i * 7);
  const s = 0.95 + r() * 0.1;
  return {
    scale: s,
    rotation: (r() - 0.5) * 0.35,
    pose: {
      headYaw: (r() - 0.5) * 0.5,
      headTilt: (r() - 0.5) * 0.18,
      shoulderL: [0.05 + (r() - 0.5) * 0.25, 0.1 + r() * 0.15],
      shoulderR: [0.25 + r() * 0.35, -0.1 - r() * 0.15],
      elbowL: 0.1 + r() * 0.5,
      elbowR: 0.2 + r() * 0.6,
      hipL: (r() - 0.5) * 0.15,
      hipR: (r() - 0.5) * 0.15,
      propTilt: -0.3 - r() * 0.4,
      lean: (r() - 0.5) * 0.06,
    },
  };
};

/** Pequena variação de tom para não repetir a mesma cor no grupo. */
export const shade = (hex: string, i: number, amt = 0.06) => {
  const r = rng(500 + i)();
  const n = parseInt(hex.slice(1), 16);
  const k = 1 + (r - 0.5) * 2 * amt;
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join("")}`;
};
