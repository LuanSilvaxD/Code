import { useMemo } from "react";
import { BufferGeometry, CanvasTexture, Color, DoubleSide, LatheGeometry, RepeatWrapping, Vector2 } from "three";
import { clamp, rand, type Vec3 } from "../utils/animation";

/**
 * Personagens bíblicos v2 (desenho próprio; 1 u = 1 m; pés em y = 0, frente para +z).
 * Formas orgânicas e sombreamento suave: tronco e saia torneados (lathe) com pregas, membros em cápsula,
 * mãos com polegar, rosto com olhos de íris e brilho, nariz, orelhas. Escudo preso por fora do braço
 * (nunca atravessa o corpo). Mesma API da v1: Figure + elencos DAVI, GOLIAS, SAUL, israelite(), philistine().
 */

const C = (h: string) => new Color(h);
const shade = (h: string, k: number) => `#${C(h).multiplyScalar(k).getHexString()}`;

export type Look = {
  skin: string; hair: string; beard?: number; beardColor?: string; hairStyle?: "short" | "curly" | "long";
  tunic: string; tunicLong?: boolean; robe?: string; cloak?: string; sash?: string;
  headcloth?: string; helmet?: "bronze" | "feather" | "crown"; scale?: string; greaves?: boolean;
  sandals?: string; eyes?: string;
};

export type Pose = {
  walk?: number; run?: number; phase?: number;
  armR?: [number, number]; armL?: [number, number]; // [rotX (frente −/trás +), rotZ (abrir)]
  head?: [number, number];
  laugh?: number; fall?: number; crouch?: number; lean?: number;
  sling?: number; // ângulo da funda girando (rad); NaN/undefined = guardada
};

export type Props = { spear?: boolean; shield?: boolean; sword?: boolean; staff?: boolean; bag?: boolean; javelin?: boolean; spearScale?: number };

/* ----------------------------------------------------------- materiais */
const Skin: React.FC<{ c: string }> = ({ c }) => <meshStandardMaterial color={c} roughness={0.62} metalness={0} />;
const Cloth: React.FC<{ c: string; side?: boolean }> = ({ c, side }) => <meshStandardMaterial color={c} roughness={0.92} metalness={0} side={side ? DoubleSide : undefined} />;
const Metal: React.FC<{ c: string; r?: number; m?: number }> = ({ c, r = 0.38, m = 0.45 }) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;

const BRONZE = "#c08a44";
const BRONZE_HI = "#e8b868";

/** Cápsula orientada no eixo y, centrada em p. */
const Cap: React.FC<{ p?: Vec3; r: number; l: number; rot?: Vec3; scale?: Vec3; children: React.ReactNode }> = ({ p = [0, 0, 0], r, l, rot, scale, children }) => (
  <mesh position={p} rotation={rot} scale={scale} castShadow receiveShadow>
    <capsuleGeometry args={[r, l, 6, 14]} />
    {children}
  </mesh>
);
const Ball: React.FC<{ p?: Vec3; r: number; s?: Vec3; rot?: Vec3; seg?: number; children: React.ReactNode }> = ({ p = [0, 0, 0], r, s, rot, seg = 16, children }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow receiveShadow>
    <sphereGeometry args={[r, seg, Math.round(seg * 0.75)]} />
    {children}
  </mesh>
);

/* ----------------------------------------------------------- geometrias torneadas */
const lathe = (pts: [number, number][], seg = 32, folds = 0, amp = 0, h = 1) => {
  const g: BufferGeometry = new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), seg);
  if (folds > 0) {
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-4) continue;
      const t = clamp(-y / h, 0, 1);
      const th = Math.atan2(x, z);
      const k = (r + amp * t * Math.sin(folds * th)) / r;
      pos.setXYZ(i, x * k, y, z * k);
    }
  }
  g.computeVertexNormals();
  return g;
};

// tronco (cintura em y=0 até a base do pescoço ~0,54); achatado em z pelo grupo
const TORSO: [number, number][] = [[0.001, -0.01], [0.138, -0.01], [0.15, 0.08], [0.168, 0.22], [0.182, 0.36], [0.176, 0.43], [0.14, 0.49], [0.085, 0.53], [0.055, 0.545], [0.001, 0.55]];
const skirtPts = (top: number, bot: number, h: number): [number, number][] =>
  Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [top + (bot - top) * Math.pow(t, 0.75), -t * h]; });

/** Textura de escamas de bronze (couraça de Golias, 1 Sm 17:5). */
const useScaleTex = (base: string) =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const g = cv.getContext("2d")!;
    const b = C(base);
    g.fillStyle = `#${b.clone().multiplyScalar(0.55).getHexString()}`;
    g.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) {
      const x = col * 8 + (row % 2 ? 4 : 0), y = row * 8;
      const grad = g.createLinearGradient(x, y, x, y + 10);
      grad.addColorStop(0, `#${b.clone().multiplyScalar(1.35).getHexString()}`);
      grad.addColorStop(1, `#${b.clone().multiplyScalar(0.72).getHexString()}`);
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(x + 4, y + 5, 3.8, 5.2, 0, 0, Math.PI * 2); g.fill();
    }
    const t = new CanvasTexture(cv);
    t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 2);
    return t;
  }, [base]);

/* ----------------------------------------------------------- cabeça */
const Head: React.FC<{ look: Look; laugh: number; blink: number }> = ({ look, laugh, blink }) => {
  const skinD = shade(look.skin, 0.8);
  const hairC = look.hair;
  const beardC = look.beardColor ?? look.hair;
  return (
    <group>
      {/* crânio e mandíbula */}
      <Ball p={[0, 0.135, 0]} r={0.1} s={[0.94, 1.08, 1]}><Skin c={look.skin} /></Ball>
      <Ball p={[0, 0.08, 0.012]} r={0.082} s={[0.95, 0.85, 0.98]}><Skin c={look.skin} /></Ball>
      {/* orelhas */}
      {[-1, 1].map((s) => <Ball key={`e${s}`} p={[0.094 * s, 0.125, -0.005]} r={0.024} s={[0.5, 1, 0.75]}><Skin c={skinD} /></Ball>)}
      {/* nariz */}
      <Cap p={[0, 0.118, 0.096]} r={0.016} l={0.025} rot={[0.35, 0, 0]}><Skin c={look.skin} /></Cap>
      <Ball p={[0, 0.104, 0.104]} r={0.017}><Skin c={look.skin} /></Ball>
      {/* olhos: branco, íris, pupila, brilho */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.038 * s, 0.147, 0.082]} scale={[1, blink, 1]}>
          <Ball r={0.019} s={[1.15, 0.85, 0.55]}><meshStandardMaterial color="#f6f1e8" roughness={0.3} /></Ball>
          <Ball p={[0, 0, 0.008]} r={0.0115} s={[1, 1, 0.5]}><meshStandardMaterial color={look.eyes ?? "#3a2414"} roughness={0.3} /></Ball>
          <Ball p={[0, 0, 0.0125]} r={0.006} s={[1, 1, 0.4]}><meshStandardMaterial color="#0c0806" roughness={0.2} /></Ball>
          <Ball p={[0.004, 0.005, 0.015]} r={0.0028} seg={6}><meshBasicMaterial color="#ffffff" /></Ball>
          {/* pálpebra superior */}
          <Ball p={[0, 0.011, 0.002]} r={0.02} s={[1.2, 0.35, 0.6]}><Skin c={skinD} /></Ball>
        </group>
      ))}
      {/* sobrancelhas */}
      {[-1, 1].map((s) => <Cap key={`b${s}`} p={[0.041 * s, 0.178, 0.09]} r={0.007} l={0.03} rot={[0, 0, Math.PI / 2 - 0.2 * s - 0.15 * laugh * s]}><Cloth c={beardC} /></Cap>)}
      {/* boca */}
      <Ball p={[0, 0.062 - 0.006 * laugh, 0.088]} r={0.024} s={[1.1, 0.18 + 0.9 * laugh, 0.4]}><meshStandardMaterial color={laugh > 0.2 ? "#3a1410" : shade(look.skin, 0.62)} roughness={0.6} /></Ball>
      {laugh > 0.2 ? <Ball p={[0, 0.07, 0.09]} r={0.02} s={[1, 0.25, 0.3]}><meshStandardMaterial color="#f0ead8" /></Ball> : null}
      {/* barba e bigode */}
      {look.beard ? (
        <group>
          {/* metade de baixo de uma casca em volta da mandíbula: cobre queixo e bochechas, deixa olhos e nariz livres */}
          <mesh position={[0, 0.088, 0.008]} scale={[1, 0.85 + 0.75 * look.beard, 1]} castShadow><sphereGeometry args={[0.093, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5]} /><Cloth c={beardC} side /></mesh>
          {[-1, 1].map((s) => <mesh key={`sb${s}`} position={[0.078 * s, 0.1, 0.01]} scale={[0.4, 1, 0.8]}><sphereGeometry args={[0.045, 10, 8]} /><Cloth c={beardC} /></mesh>)}
          <Cap p={[0, 0.085, 0.098]} r={0.012} l={0.05} rot={[0, 0, Math.PI / 2]}><Cloth c={beardC} /></Cap>
          <Ball p={[0, 0.064 - 0.006 * laugh, 0.1]} r={0.022} s={[1.1, 0.2 + 0.9 * laugh, 0.35]}><meshStandardMaterial color={laugh > 0.2 ? "#3a1410" : "#4a2a1c"} /></Ball>
        </group>
      ) : null}
      {/* cabelo / cobertura */}
      {look.helmet === "bronze" || look.helmet === "feather" ? (
        <group>
          <mesh position={[0, 0.172, -0.008]} castShadow><sphereGeometry args={[0.114, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><Metal c={BRONZE} /></mesh>
          <mesh position={[0, 0.178, -0.008]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.113, 0.011, 8, 28]} /><Metal c={BRONZE_HI} r={0.3} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[0.104 * s, 0.11, -0.005]} rotation={[0, 0.5 * s, 0]} scale={[0.35, 1, 1]} castShadow><sphereGeometry args={[0.055, 10, 8]} /><Metal c={BRONZE} /></mesh>)}
          {look.helmet === "feather"
            ? Array.from({ length: 15 }, (_, i) => {
                const a = -Math.PI * 0.6 + (i / 14) * Math.PI * 1.2;
                return (
                  <mesh key={i} position={[Math.sin(a) * 0.1, 0.29 + 0.03 * Math.cos(a), Math.cos(a) * 0.035 - 0.005]} rotation={[0, 0, -Math.sin(a) * 0.4]} castShadow>
                    <capsuleGeometry args={[0.013, 0.13, 3, 6]} />
                    <meshStandardMaterial color={i % 2 ? "#efe6d2" : "#d4c4a4"} roughness={0.95} />
                  </mesh>
                );
              })
            : <Cap p={[0, 0.27, -0.01]} r={0.012} l={0.04}><Metal c={BRONZE_HI} /></Cap>}
        </group>
      ) : look.headcloth ? (
        <group>
          <mesh position={[0, 0.168, -0.008]} castShadow><sphereGeometry args={[0.118, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><Cloth c={look.headcloth} side /></mesh>
          {/* pano caindo atrás e dos lados */}
          <mesh position={[0, 0.07, -0.012]} castShadow><cylinderGeometry args={[0.118, 0.15, 0.2, 18, 1, true, Math.PI * 0.36, Math.PI * 1.28]} /><Cloth c={look.headcloth} side /></mesh>
          <mesh position={[0, 0.19, -0.008]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.118, 0.013, 8, 28]} /><Cloth c="#4a3020" /></mesh>
        </group>
      ) : (
        <group>
          <mesh position={[0, 0.145, -0.006]} castShadow><sphereGeometry args={[0.108, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} /><Cloth c={hairC} /></mesh>
          <Ball p={[0, 0.13, -0.035]} r={0.098} s={[1, 1, 0.9]}><Cloth c={hairC} /></Ball>
          {look.hairStyle === "curly"
            ? Array.from({ length: 22 }, (_, i) => {
                const a = (i / 22) * Math.PI * 2;
                const up = i % 2 ? 0.215 : 0.185;
                const rr = i % 2 ? 0.085 : 0.1;
                if (Math.cos(a) > 0.72 && up < 0.2) return null; // deixa a testa livre
                return <Ball key={i} p={[Math.sin(a) * rr, up + 0.012 * Math.sin(i * 2.3), Math.cos(a) * rr - 0.02]} r={0.038} seg={10}><Cloth c={i % 3 ? hairC : shade(hairC, 1.25)} /></Ball>;
              })
            : null}
          {look.hairStyle === "long" ? <Ball p={[0, 0.06, -0.06]} r={0.1} s={[1.05, 1.2, 0.6]}><Cloth c={hairC} /></Ball> : null}
        </group>
      )}
      {look.helmet === "crown" ? (
        <group position={[0, 0.215, -0.004]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.104, 0.014, 8, 28]} /><Metal c="#e0b848" r={0.25} m={0.8} /></mesh>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.106, 0.104, 0.04, 28, 1, true]} /><meshStandardMaterial color="#d8b040" metalness={0.8} roughness={0.25} side={DoubleSide} /></mesh>
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.106, 0.055, Math.cos(a) * 0.106]}><coneGeometry args={[0.017, 0.045, 6]} /><Metal c="#f0c858" r={0.25} m={0.8} /></mesh>; })}
          <Ball p={[0, 0.02, 0.108]} r={0.012} seg={8}><meshStandardMaterial color="#8a1a2a" emissive="#5a0a14" emissiveIntensity={0.4} roughness={0.2} /></Ball>
        </group>
      ) : null}
    </group>
  );
};

/** Funda: bolsa de couro com duas cordas, girando em volta da mão (ângulo a). */
const Sling: React.FC<{ a: number }> = ({ a }) => {
  const R = 0.5;
  const px = Math.cos(a) * R, py = Math.sin(a) * R;
  return (
    <group>
      {[-0.012, 0.012].map((o) => <mesh key={o} position={[px / 2, py / 2, o]} rotation={[0, 0, a - Math.PI / 2]}><cylinderGeometry args={[0.005, 0.005, R, 4]} /><meshStandardMaterial color="#7a5a34" /></mesh>)}
      <Ball p={[px, py, 0]} r={0.04} s={[1, 0.7, 1]}><meshStandardMaterial color="#5a3a20" roughness={0.9} /></Ball>
      <Ball p={[px, py + 0.012, 0]} r={0.026}><meshStandardMaterial color="#bdb5a4" roughness={0.5} /></Ball>
    </group>
  );
};

/* ----------------------------------------------------------- corpo */
export const Figure: React.FC<{ f: number; look: Look; pose?: Pose; props?: Props; h?: number; seed?: number; position?: Vec3; rotY?: number }> = ({ f, look, pose = {}, props = {}, h = 1.72, seed = 0, position = [0, 0, 0], rotY = 0 }) => {
  const k = h / 1.72;
  const ff = f + seed * 23;
  const run = clamp(pose.run ?? 0, 0, 1), walk = clamp(pose.walk ?? 0, 0, 1) * (1 - run);
  const ph = pose.phase ?? ff * (0.22 + 0.16 * run);
  const sw = Math.sin(ph);
  const legA = (0.5 * walk + 0.95 * run) * sw;
  const bob = (0.025 * walk + 0.06 * run) * Math.abs(Math.sin(ph));
  const breathe = 1 + 0.012 * Math.sin(ff / 16);
  const blink = (ff % 97) < 3 || ((ff + 40) % 151) < 3 ? 0.12 : 1;
  const laugh = clamp(pose.laugh ?? 0, 0, 1);
  const fall = clamp(pose.fall ?? 0, 0, 1);
  const crouch = clamp(pose.crouch ?? 0, 0, 1);
  const lean = (pose.lean ?? 0) + 0.18 * run;
  const scaleTex = useScaleTex(look.scale ?? BRONZE);
  // braços em repouso ficam afastados do corpo (não atravessam a saia)
  const armR = pose.armR ?? [-(0.45 * walk + 0.9 * run) * sw, 0.16];
  const armL = pose.armL ?? [(0.45 * walk + 0.9 * run) * sw, -0.16];
  const headR = pose.head ?? [0.03 * Math.sin(ff / 40), 0.05 * Math.sin(ff / 70)];
  const sling = pose.sling;
  const hip = 0.9 - 0.25 * crouch;
  const tunicC = look.scale ? "#6a5440" : look.tunic;
  const longSkirt = !!(look.tunicLong || look.robe);
  const skirtLen = longSkirt ? 0.84 : 0.5;
  const skirtBot = longSkirt ? 0.29 : 0.25;
  const skirtGeo = useMemo(() => lathe(skirtPts(0.142, skirtBot, skirtLen), 40, 9, 0.014, skirtLen), [skirtBot, skirtLen]);
  const torsoGeo = useMemo(() => lathe(TORSO, 32), []);
  const shellGeo = useMemo(() => lathe(TORSO.map(([r, y]) => [r + 0.01, y] as [number, number]).slice(1, 7), 32), []);
  const kiltGeo = useMemo(() => lathe(skirtPts(0.15, 0.215, 0.26), 32), []);
  const sp = props.spearScale ?? 1;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={k}>
      <group rotation={[fall * 1.45, 0, 0]}>
        <group position={[0, bob, 0]} rotation={[lean, 0, 0]}>
          {/* pernas */}
          {[-1, 1].map((s) => {
            const a = s * legA;
            return (
              <group key={`leg${s}`} position={[0.085 * s, hip, 0]} rotation={[a - 0.5 * crouch, 0, 0]}>
                <Cap p={[0, -0.2, 0]} r={0.068} l={0.28}><Skin c={look.skin} /></Cap>
                <group position={[0, -0.42, 0]} rotation={[Math.max(0, -a) * 0.9 + 0.9 * crouch, 0, 0]}>
                  <Cap p={[0, -0.2, 0]} r={0.052} l={0.3}><Skin c={look.skin} /></Cap>
                  {look.greaves ? <mesh position={[0, -0.2, 0.008]} castShadow><cylinderGeometry args={[0.064, 0.056, 0.3, 16]} /><Metal c={BRONZE} /></mesh> : null}
                  {/* pé e sandália */}
                  <Cap p={[0, -0.415, 0.05]} r={0.042} l={0.11} rot={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]}><Skin c={look.skin} /></Cap>
                  <mesh position={[0, -0.452, 0.05]} castShadow><boxGeometry args={[0.095, 0.022, 0.24]} /><Cloth c={look.sandals ?? "#6a4428"} /></mesh>
                  {[0.0, 0.07].map((z) => <mesh key={z} position={[0, -0.418, 0.02 + z]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.045, 0.007, 6, 14, Math.PI]} /><Cloth c={look.sandals ?? "#6a4428"} /></mesh>)}
                </group>
              </group>
            );
          })}
          {/* saia da túnica com pregas */}
          <group position={[0, hip + 0.04, 0]} rotation={[-0.55 * crouch, 0, 0]} scale={[1, 1 - 0.25 * crouch, 0.82 + 0.5 * crouch]}>
            <mesh geometry={skirtGeo} castShadow receiveShadow><Cloth c={look.robe ?? tunicC} side /></mesh>
            <mesh position={[0, -skirtLen, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[skirtBot, 0.012, 6, 40]} /><Cloth c={shade(look.robe ?? tunicC, 0.7)} /></mesh>
            {look.scale ? <mesh geometry={kiltGeo} castShadow><meshStandardMaterial map={scaleTex} color="#ffffff" metalness={0.35} roughness={0.42} side={DoubleSide} /></mesh> : null}
          </group>
          {/* tronco */}
          <group position={[0, hip + 0.02, 0]} scale={[1, breathe, 0.74]}>
            <mesh geometry={torsoGeo} castShadow receiveShadow><Cloth c={tunicC} /></mesh>
            {look.scale ? <mesh geometry={shellGeo} castShadow><meshStandardMaterial map={scaleTex} color="#ffffff" metalness={0.35} roughness={0.42} side={DoubleSide} /></mesh> : null}
            {/* decote em V */}
            <mesh position={[0, 0.47, 0.13]} rotation={[0.5, 0, Math.PI]}><coneGeometry args={[0.04, 0.08, 3]} /><Skin c={look.skin} /></mesh>
            {/* cinto / faixa */}
            <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.145, 0.026, 8, 32]} /><Cloth c={look.sash ?? "#5a3a22"} /></mesh>
            <mesh position={[0.06, -0.05, 0.14]} rotation={[0, 0, 0.15]}><boxGeometry args={[0.04, 0.12, 0.012]} /><Cloth c={look.sash ?? "#5a3a22"} /></mesh>
          </group>
          {/* manto: cai pelas costas e passa sobre o ombro esquerdo */}
          {look.cloak ? (
            <group>
              <mesh position={[0, hip + 0.03, -0.015]} scale={[1, 1, 0.78]} castShadow><cylinderGeometry args={[0.2, 0.32, longSkirt ? 1.3 : 1.0, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76]} /><Cloth c={look.cloak} side /></mesh>
              <mesh position={[-0.1, hip + 0.49, 0]} rotation={[0, 0, 0.5]} scale={[1, 0.55, 0.85]} castShadow><sphereGeometry args={[0.13, 14, 10]} /><Cloth c={look.cloak} /></mesh>
              <mesh position={[-0.02, hip + 0.3, 0.115]} rotation={[0, 0, 0.75]} castShadow><boxGeometry args={[0.07, 0.48, 0.02]} /><Cloth c={look.cloak} /></mesh>
              <Ball p={[-0.16, hip + 0.46, 0.1]} r={0.022} seg={10}><Metal c="#d8b040" m={0.7} r={0.3} /></Ball>
            </group>
          ) : null}
          {/* braços */}
          {[-1, 1].map((s) => {
            const right = s > 0;
            const [rx, rz] = right ? armR : armL;
            return (
              <group key={`arm${s}`} position={[0.2 * s, hip + 0.47, 0]} rotation={[rx, 0, rz * s]}>
                {/* ombro + manga */}
                <Ball r={0.075} s={[1, 0.95, 0.9]}>{look.scale ? <Metal c={BRONZE} /> : <Cloth c={tunicC} />}</Ball>
                <mesh position={[0, -0.08, 0]} castShadow><cylinderGeometry args={[0.068, 0.078, 0.16, 16, 1, true]} />{look.scale ? <meshStandardMaterial color={BRONZE} metalness={0.45} roughness={0.38} side={DoubleSide} /> : <Cloth c={tunicC} side />}</mesh>
                <Cap p={[0, -0.13, 0]} r={0.05} l={0.18}><Skin c={look.skin} /></Cap>
                <group position={[0, -0.27, 0]}>
                  <Cap p={[0, -0.11, 0]} r={0.043} l={0.17}><Skin c={look.skin} /></Cap>
                  {look.scale ? <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.05, 0.048, 0.08, 12]} /><Metal c={BRONZE} /></mesh> : null}
                  {/* mão */}
                  <group position={[0, -0.25, 0]}>
                    <Ball r={0.045} s={[0.75, 1.1, 0.55]}><Skin c={look.skin} /></Ball>
                    <Cap p={[-0.03 * s, 0.005, 0.02]} r={0.014} l={0.03} rot={[0, 0, 0.6 * s]}><Skin c={look.skin} /></Cap>
                    {/* lança em pé, ao lado do corpo */}
                    {right && props.spear ? (
                      <group rotation={[-rx, 0, -rz * s]}>
                        <mesh position={[0.02, 0.55 + 0.3 * (sp - 1), 0]} castShadow><cylinderGeometry args={[0.022 * sp, 0.026 * sp, 2.6 + 0.6 * (sp - 1), 10]} /><Cloth c="#6a4a2a" /></mesh>
                        <mesh position={[0.02, 1.85 + 0.6 * (sp - 1) + 0.18 * sp, 0]} castShadow><coneGeometry args={[0.045 * sp, 0.36 * sp, 8]} /><Metal c="#9aa0a8" r={0.3} m={0.7} /></mesh>
                        <mesh position={[0.02, 1.85 + 0.6 * (sp - 1), 0]}><cylinderGeometry args={[0.03 * sp, 0.03 * sp, 0.06, 10]} /><Metal c={BRONZE} /></mesh>
                      </group>
                    ) : null}
                    {right && props.staff ? (
                      <group rotation={[-rx, 0, -rz * s]}>
                        <mesh position={[0.02, 0.02, 0]} castShadow><cylinderGeometry args={[0.02, 0.024, 1.58, 8]} /><Cloth c="#7a5634" /></mesh>
                        <mesh position={[0.09, 0.81, 0]}><torusGeometry args={[0.07, 0.02, 8, 14, Math.PI]} /><Cloth c="#7a5634" /></mesh>
                      </group>
                    ) : null}
                    {right && props.sword ? <group position={[0, -0.02, 0.03]} rotation={[Math.PI / 2, 0, 0]}><mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.008, 0.024, 0.68, 4]} /><Metal c="#b8bcc4" r={0.25} m={0.8} /></mesh><mesh><boxGeometry args={[0.16, 0.03, 0.04]} /><Metal c={BRONZE} /></mesh></group> : null}
                    {right && sling !== undefined && !Number.isNaN(sling) ? <group rotation={[0, Math.PI / 2, 0]}><Sling a={sling} /></group> : null}
                    {/* escudo redondo preso POR FORA do braço esquerdo, de pé e paralelo ao flanco: não cruza o corpo */}
                    {!right && props.shield ? (
                      <group rotation={[-rx, 0, -rz * s]}>
                        <group position={[-0.1, 0.14, 0.03]} rotation={[0, 0.35, 0]}>
                          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[0.34, 0.34, 0.04, 32]} />{look.helmet === "feather" ? <Metal c="#9a6a34" r={0.5} m={0.35} /> : <Cloth c="#8a5a32" />}</mesh>
                          <mesh position={[-0.022, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.33, 0.018, 8, 40]} /><Metal c={look.helmet === "feather" ? BRONZE_HI : "#5a4030"} r={0.35} m={look.helmet === "feather" ? 0.5 : 0} /></mesh>
                          <mesh position={[-0.028, 0, 0]} rotation={[0, 0, Math.PI / 2]}><sphereGeometry args={[0.07, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Metal c={BRONZE_HI} r={0.3} m={0.6} /></mesh>
                          {look.helmet === "feather" ? null : [0.15, 0.24].map((r) => <mesh key={r} position={[-0.021, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[r, 0.006, 4, 32]} /><Cloth c="#5a3a20" /></mesh>)}
                        </group>
                      </group>
                    ) : null}
                  </group>
                </group>
              </group>
            );
          })}
          {/* bolsa de pastor pendurada no quadril esquerdo, alça cruzando o peito */}
          {props.bag ? (
            <group>
              <group position={[-0.235, hip - 0.04, 0.02]} rotation={[0, 0, 0.12]}>
                <Ball r={0.085} s={[0.55, 1, 0.9]}><Cloth c="#8a6238" /></Ball>
                <Ball p={[0.005, 0.05, 0]} r={0.07} s={[0.6, 0.45, 0.95]}><Cloth c="#6a4626" /></Ball>
              </group>
              <mesh position={[0, hip + 0.28, 0]} rotation={[0, 0, -0.62]} scale={[1, 1, 0.78]}><torusGeometry args={[0.21, 0.011, 6, 30]} /><Cloth c="#5a3a20" /></mesh>
            </group>
          ) : null}
          {/* dardo de bronze às costas, entre os ombros (1 Sm 17:6) */}
          {props.javelin ? <group position={[0, hip + 0.36, -0.19]} rotation={[0, 0, 0.85]}><mesh castShadow><cylinderGeometry args={[0.02, 0.02, 1.3, 10]} /><Metal c={BRONZE} /></mesh><mesh position={[0, 0.72, 0]}><coneGeometry args={[0.035, 0.16, 8]} /><Metal c={BRONZE_HI} /></mesh></group> : null}
          {/* pescoço + cabeça */}
          <Cap p={[0, hip + 0.6, 0]} r={0.05} l={0.06}><Skin c={look.skin} /></Cap>
          <group position={[0, hip + 0.62, 0.01]} rotation={[headR[0] - 0.35 * laugh, headR[1], 0]} scale={1.12}>
            <Head look={look} laugh={laugh} blink={blink} />
          </group>
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ elencos */

export const DAVI: Look = { skin: "#c98f62", hair: "#5a3418", hairStyle: "curly", tunic: "#d8c49a", sash: "#8a5a2a", cloak: "#9a6a3a", sandals: "#6a4428", eyes: "#3a2414" };
export const GOLIAS: Look = { skin: "#b07a52", hair: "#2a1a10", beard: 1, beardColor: "#3a2416", tunic: "#5a3a2a", helmet: "feather", scale: "#c08a44", greaves: true, sash: "#3a2418", sandals: "#4a3020" };
export const SAUL: Look = { skin: "#b9805a", hair: "#3a2a1c", beard: 1, beardColor: "#4a3626", tunic: "#6a2a3a", tunicLong: true, robe: "#5a1f30", cloak: "#c8a040", helmet: "crown", sash: "#c8a040" };
export const ARMOR_SAUL: Look = { ...DAVI, cloak: undefined, helmet: "bronze", scale: "#a87a42", greaves: true };

/** Soldados variados (israelitas: lenço e túnicas terrosas; filisteus: penacho e escamas). */
export const israelite = (i: number): Look => {
  const tunics = ["#a88a5a", "#8a6a4a", "#b49a6a", "#7a5a3a", "#9a7a50"];
  const cloths = ["#d8cdb0", "#c8b48a", "#b8a27a", "#e0d4b8"];
  const skins = ["#c08a5e", "#a87450", "#cf9a70", "#b47c52"];
  return { skin: skins[i % 4], hair: "#2e1e12", beard: rand(`ib${i}`) > 0.3 ? 0.6 + rand(`ibb${i}`) * 0.4 : 0, beardColor: "#2a1a10", tunic: tunics[i % 5], headcloth: cloths[i % 4], sash: "#4a3020", cloak: rand(`ic${i}`) > 0.6 ? "#6a4a32" : undefined };
};
export const philistine = (i: number): Look => {
  const tunics = ["#6a3a2a", "#5a4030", "#7a4a32"];
  const skins = ["#b88660", "#a6744e", "#c4906a"];
  return { skin: skins[i % 3], hair: "#22160e", beard: 0, tunic: tunics[i % 3], helmet: "feather", scale: i % 2 ? "#a8743a" : undefined, sash: "#3a2418" };
};
