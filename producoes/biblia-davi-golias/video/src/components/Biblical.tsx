import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import { CanvasTexture, Color, DoubleSide, RepeatWrapping } from "three";
import { clamp, rand, type Vec3 } from "../utils/animation";

/**
 * Personagens bíblicos (desenho próprio, low-poly detalhado; 1 u = 1 m; pés em y = 0, frente para +z).
 * Um único corpo paramétrico com figurino, armadura, adereços e poses. Usado por Davi, Golias, Saul, soldados.
 */

const C = (h: string) => new Color(h);

export type Look = {
  skin: string; hair: string; beard?: number; beardColor?: string; hairStyle?: "short" | "curly" | "long";
  tunic: string; tunicLong?: boolean; robe?: string; cloak?: string; sash?: string;
  headcloth?: string; helmet?: "bronze" | "feather" | "crown"; scale?: string; greaves?: boolean;
  sandals?: string; eyes?: string;
};

export type Pose = {
  walk?: number; run?: number; phase?: number;
  armR?: [number, number]; armL?: [number, number]; // [rotX (frente/trás), rotZ (abrir)]
  head?: [number, number]; // [inclinar p/ trás (−) / frente (+), virar]
  laugh?: number; fall?: number; crouch?: number; lean?: number;
  sling?: number; // ângulo da funda girando (rad); NaN/undefined = funda guardada na cintura
};

export type Props = { spear?: boolean; shield?: boolean; sword?: boolean; staff?: boolean; bag?: boolean; javelin?: boolean; spearScale?: number };

/** Textura de escamas de bronze (couraça de Golias, 1 Sm 17:5). */
const useScaleTex = (base: string) =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const g = cv.getContext("2d")!;
    const b = C(base);
    g.fillStyle = `#${b.clone().multiplyScalar(0.6).getHexString()}`;
    g.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) {
      const x = col * 8 + (row % 2 ? 4 : 0), y = row * 8;
      const grad = g.createLinearGradient(x, y, x, y + 10);
      grad.addColorStop(0, `#${b.clone().multiplyScalar(1.25).getHexString()}`);
      grad.addColorStop(1, `#${b.clone().multiplyScalar(0.7).getHexString()}`);
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(x + 4, y + 5, 4, 5.5, 0, 0, Math.PI * 2); g.fill();
    }
    const t = new CanvasTexture(cv);
    t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(2, 2);
    return t;
  }, [base]);

const M: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number }> = ({ c, r = 0.8, m = 0, e, ei = 0 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} flatShading emissive={e ?? "#000"} emissiveIntensity={ei} />
);
const Box: React.FC<{ p?: Vec3; s: Vec3; c: string; r?: Vec3; rad?: number; m?: number; rough?: number }> = ({ p = [0, 0, 0], s, c, r, rad, m = 0, rough = 0.8 }) => (
  <RoundedBox args={s} radius={rad ?? Math.min(...s) * 0.25} smoothness={2} position={p} rotation={r} castShadow receiveShadow>
    <M c={c} m={m} r={rough} />
  </RoundedBox>
);
const Cyl: React.FC<{ p?: Vec3; r1: number; r2: number; h: number; c: string; rot?: Vec3; seg?: number; m?: number; rough?: number; open?: boolean }> = ({ p = [0, 0, 0], r1, r2, h, c, rot, seg = 10, m = 0, rough = 0.8, open }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r1, r2, h, seg, 1, open]} />
    <meshStandardMaterial color={c} roughness={rough} metalness={m} flatShading side={open ? DoubleSide : undefined} />
  </mesh>
);

const BRONZE = "#c08a44";
const BRONZE_HI = "#e8b868";

const Head: React.FC<{ look: Look; laugh: number; blink: number }> = ({ look, laugh, blink }) => {
  const skinD = `#${C(look.skin).multiplyScalar(0.82).getHexString()}`;
  return (
    <group>
      {/* crânio + rosto */}
      <Box s={[0.2, 0.25, 0.22]} c={look.skin} rad={0.07} p={[0, 0.125, 0]} />
      <Box s={[0.05, 0.06, 0.05]} c={skinD} p={[0, 0.115, 0.115]} rad={0.015} />
      {/* olhos e sobrancelhas */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.048 * s, 0.155, 0.112]} scale={[1, blink, 1]}><boxGeometry args={[0.036, 0.022, 0.006]} /><meshStandardMaterial color="#f4efe6" /></mesh>
          <mesh position={[0.048 * s, 0.155, 0.116]} scale={[1, blink, 1]}><boxGeometry args={[0.016, 0.018, 0.004]} /><meshStandardMaterial color={look.eyes ?? "#2a1c12"} /></mesh>
          <mesh position={[0.05 * s, 0.183, 0.112]} rotation={[0, 0, -0.18 * s - 0.15 * laugh * s]}><boxGeometry args={[0.05, 0.012, 0.01]} /><meshStandardMaterial color={look.beardColor ?? look.hair} /></mesh>
        </group>
      ))}
      {/* boca (abre ao rir) */}
      <mesh position={[0, 0.07 - 0.008 * laugh, 0.112]}><boxGeometry args={[0.06, 0.008 + 0.03 * laugh, 0.006]} /><meshStandardMaterial color={laugh > 0.2 ? "#3a1410" : skinD} /></mesh>
      {/* barba */}
      {look.beard ? (
        <group>
          <Box s={[0.21, 0.09 + 0.08 * look.beard, 0.08]} c={look.beardColor ?? look.hair} p={[0, 0.04 - 0.04 * look.beard, 0.085]} rad={0.03} />
          <Box s={[0.05, 0.02, 0.01]} c={look.skin} p={[0, 0.07 - 0.008 * laugh, 0.128]} rad={0.004} />
        </group>
      ) : null}
      {/* cabelo / cobertura */}
      {look.helmet === "bronze" || look.helmet === "feather" ? (
        <group>
          <mesh position={[0, 0.2, 0]} scale={[1, 0.85, 1.05]} castShadow><sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={BRONZE} m={0.3} r={0.4} /></mesh>
          <Cyl p={[0, 0.2, 0]} r1={0.135} r2={0.135} h={0.04} c={BRONZE_HI} m={0.3} rough={0.35} seg={16} />
          {/* abas laterais (bochecheiras) */}
          {[-1, 1].map((s) => <Box key={s} s={[0.02, 0.12, 0.08]} c={BRONZE} m={0.3} p={[0.11 * s, 0.13, 0.03]} rough={0.4} />)}
          {look.helmet === "feather" ? Array.from({ length: 13 }, (_, i) => {
            const a = -Math.PI * 0.55 + (i / 12) * Math.PI * 1.1;
            return <mesh key={i} position={[Math.sin(a) * 0.12, 0.31, Math.cos(a) * 0.04 - 0.01]} rotation={[0, 0, -Math.sin(a) * 0.35]}><boxGeometry args={[0.03, 0.17, 0.008]} /><meshStandardMaterial color={i % 2 ? "#e8e0cc" : "#c8b89a"} roughness={0.9} flatShading /></mesh>;
          }) : null}
        </group>
      ) : look.headcloth ? (
        <group>
          <Box s={[0.235, 0.11, 0.245]} c={look.headcloth} p={[0, 0.235, -0.005]} rad={0.05} />
          <Box s={[0.25, 0.24, 0.04]} c={look.headcloth} p={[0, 0.12, -0.12]} rad={0.015} />
          {[-1, 1].map((s) => <Box key={s} s={[0.03, 0.22, 0.17]} c={look.headcloth!} p={[0.115 * s, 0.13, -0.03]} rad={0.012} />)}
          <Cyl p={[0, 0.255, 0]} r1={0.122} r2={0.122} h={0.03} c="#3a2a1c" seg={14} />
        </group>
      ) : (
        <group>
          {look.hairStyle === "curly"
            ? Array.from({ length: 16 }, (_, i) => {
                const a = (i / 16) * Math.PI * 2;
                return <mesh key={i} position={[Math.cos(a) * 0.1, 0.235 + 0.02 * Math.sin(i * 2.3), Math.sin(a) * 0.1 - 0.015]}><icosahedronGeometry args={[0.055, 0]} /><M c={look.hair} r={0.9} /></mesh>;
              })
            : <Box s={[0.22, 0.09, 0.23]} c={look.hair} p={[0, 0.24, -0.01]} rad={0.04} />}
          <Box s={[0.22, 0.16, 0.06]} c={look.hair} p={[0, 0.16, -0.1]} rad={0.03} />
        </group>
      )}
      {look.helmet === "crown" ? (
        <group position={[0, 0.25, 0]}>
          <Cyl r1={0.118} r2={0.118} h={0.035} c="#d8b040" m={0.8} rough={0.25} seg={16} />
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.118, 0.035, Math.sin(a) * 0.118]}><coneGeometry args={[0.018, 0.05, 4]} /><M c="#e8c050" m={0.8} r={0.25} /></mesh>; })}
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
      <mesh position={[px / 2, py / 2, 0]} rotation={[0, 0, a - Math.PI / 2]}><cylinderGeometry args={[0.006, 0.006, R, 4]} /><meshStandardMaterial color="#7a5a34" /></mesh>
      <mesh position={[px, py, 0]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color="#5a3a20" roughness={0.9} /></mesh>
      <mesh position={[px, py, 0.01]}><sphereGeometry args={[0.028, 8, 6]} /><meshStandardMaterial color="#b8b0a0" roughness={0.6} /></mesh>
    </group>
  );
};

export const Figure: React.FC<{ f: number; look: Look; pose?: Pose; props?: Props; h?: number; seed?: number; position?: Vec3; rotY?: number }> = ({ f, look, pose = {}, props = {}, h = 1.72, seed = 0, position = [0, 0, 0], rotY = 0 }) => {
  const k = h / 1.72;
  const ff = f + seed * 23;
  const run = clamp(pose.run ?? 0, 0, 1), walk = clamp(pose.walk ?? 0, 0, 1) * (1 - run);
  const ph = pose.phase ?? ff * (0.22 + 0.16 * run);
  const sw = Math.sin(ph);
  const legA = (0.5 * walk + 0.95 * run) * sw;
  const bob = (0.025 * walk + 0.06 * run) * Math.abs(Math.sin(ph));
  const breathe = 1 + 0.012 * Math.sin(ff / 16);
  const blink = (ff % 97) < 3 || ((ff + 40) % 151) < 3 ? 0.15 : 1;
  const laugh = clamp(pose.laugh ?? 0, 0, 1);
  const fall = clamp(pose.fall ?? 0, 0, 1);
  const crouch = clamp(pose.crouch ?? 0, 0, 1);
  const lean = (pose.lean ?? 0) + 0.18 * run;
  const scaleTex = useScaleTex(look.scale ?? BRONZE);
  const armR = pose.armR ?? [-(0.45 * walk + 0.9 * run) * sw, 0.08];
  const armL = pose.armL ?? [(0.45 * walk + 0.9 * run) * sw, -0.08];
  const headR = pose.head ?? [0.03 * Math.sin(ff / 40), 0.05 * Math.sin(ff / 70)];
  const sling = pose.sling;
  const hip = 0.9 - 0.25 * crouch;
  // queda para a frente (Golias): gira em torno dos pés
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={k}>
      <group rotation={[fall * 1.45, 0, 0]}>
        <group position={[0, bob, 0]} rotation={[lean, 0, 0]}>
          {/* pernas */}
          {[-1, 1].map((s) => {
            const a = s * legA;
            return (
              <group key={`leg${s}`} position={[0.08 * s, hip, 0]} rotation={[a - 0.5 * crouch, 0, 0]}>
                <Cyl p={[0, -0.21, 0]} r1={0.08} r2={0.064} h={0.42} c={look.skin} />
                <group position={[0, -0.42, 0]} rotation={[Math.max(0, -a) * 0.9 + 0.9 * crouch, 0, 0]}>
                  <Cyl p={[0, -0.21, 0]} r1={0.064} r2={0.05} h={0.42} c={look.skin} />
                  {look.greaves ? <Cyl p={[0, -0.2, 0.01]} r1={0.058} r2={0.05} h={0.34} c={BRONZE} m={0.3} rough={0.4} /> : null}
                  {/* sandália */}
                  <Box p={[0, -0.44, 0.04]} s={[0.09, 0.04, 0.24]} c={look.sandals ?? "#6a4428"} rad={0.015} />
                  <Box p={[0, -0.4, 0.06]} s={[0.095, 0.015, 0.03]} c={look.sandals ?? "#6a4428"} rad={0.005} />
                </group>
              </group>
            );
          })}
          {/* túnica (saia em tronco de cone) */}
          <group position={[0, hip + 0.02, 0]}>
            <Cyl p={[0, -0.24 - (look.tunicLong ? 0.16 : 0), 0]} r1={0.2} r2={look.tunicLong ? 0.3 : 0.27} h={look.tunicLong ? 0.8 : 0.5} c={look.scale ? "#7a6a52" : look.tunic} seg={12} />
            {!look.tunicLong ? <Cyl p={[0, -0.47, 0]} r1={0.272} r2={0.275} h={0.05} c={`#${C(look.tunic).multiplyScalar(0.7).getHexString()}`} seg={12} /> : null}
            {look.scale ? (
              <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.21, 0.28, 0.46, 14, 1, true]} /><meshStandardMaterial map={scaleTex} color="#ffffff" metalness={0.25} roughness={0.42} side={DoubleSide} /></mesh>
            ) : null}
            {look.robe ? <Cyl p={[0, -0.36, -0.01]} r1={0.2} r2={0.3} h={0.72} c={look.robe} seg={12} /> : null}
          </group>
          {/* tronco */}
          <group position={[0, hip + 0.3, 0]} scale={[1, breathe, 1]}>
            <Box s={[0.4, 0.52, 0.24]} c={look.tunic} rad={0.08} />
            <Box p={[0, 0.2, 0]} s={[0.44, 0.13, 0.25]} c={look.tunic} rad={0.06} />
            {look.scale ? (
              <mesh position={[0, 0.0, 0]}><boxGeometry args={[0.415, 0.53, 0.255]} /><meshStandardMaterial map={scaleTex} color="#ffffff" metalness={0.25} roughness={0.42} /></mesh>
            ) : null}
            {/* cinto / faixa */}
            <Box p={[0, -0.23, 0]} s={[0.42, 0.08, 0.26]} c={look.sash ?? "#5a3a22"} rad={0.025} />
            {/* manto sobre um ombro */}
            {look.cloak ? <Box p={[0.04, 0.02, -0.115]} s={[0.4, 0.58, 0.04]} r={[0.08, 0, 0.12]} c={look.cloak} rad={0.015} /> : null}
            {look.cloak ? <Box p={[-0.13, 0.17, 0]} s={[0.14, 0.18, 0.24]} r={[0, 0, 0.35]} c={look.cloak} rad={0.03} /> : null}
          </group>
          {/* braços */}
          {[-1, 1].map((s) => {
            const right = s > 0;
            const [rx, rz] = right ? armR : armL;
            return (
              <group key={`arm${s}`} position={[0.235 * s, hip + 0.52, 0]} rotation={[rx, 0, rz * s]}>
                <Box p={[0, -0.08, 0]} s={[0.15, 0.2, 0.15]} c={look.scale ? BRONZE : look.tunic} rad={0.05} m={look.scale ? 0.3 : 0} />
                <Cyl p={[0, -0.25, 0]} r1={0.06} r2={0.055} h={0.28} c={look.skin} />
                <group position={[0, -0.4, 0]}>
                  <Cyl p={[0, -0.1, 0]} r1={0.055} r2={0.046} h={0.24} c={look.skin} />
                  <Box p={[0, -0.25, 0.005]} s={[0.085, 0.1, 0.06]} c={look.skin} rad={0.025} />
                  {/* adereços nas mãos */}
                  {right && props.spear ? (
                    <group position={[0, -0.24, 0]} rotation={[Math.PI / 2 - rx, 0, 0]}>
                      <Cyl p={[0, 0.2, 0]} r1={0.03 * (props.spearScale ?? 1)} r2={0.03 * (props.spearScale ?? 1)} h={2.6} c="#6a4a2a" seg={8} />
                      <mesh position={[0, 1.6, 0]}><coneGeometry args={[0.05 * (props.spearScale ?? 1), 0.38 * (props.spearScale ?? 1), 6]} /><M c="#8a8e96" m={0.7} r={0.3} /></mesh>
                    </group>
                  ) : null}
                  {right && props.staff ? (
                    <group position={[0, -0.24, 0.02]} rotation={[-rx, 0, 0]}>
                      <Cyl p={[0, 0.35, 0]} r1={0.022} r2={0.025} h={1.6} c="#7a5634" seg={7} />
                      <mesh position={[0.06, 1.17, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.07, 0.02, 6, 10, Math.PI]} /><meshStandardMaterial color="#7a5634" flatShading /></mesh>
                    </group>
                  ) : null}
                  {right && props.sword ? <group position={[0, -0.26, 0.04]} rotation={[Math.PI / 2, 0, 0]}><Cyl p={[0, 0.35, 0]} r1={0.022} r2={0.006} h={0.7} c="#b8bcc4" m={0.7} rough={0.3} seg={4} /><Box p={[0, 0, 0]} s={[0.16, 0.03, 0.04]} c={BRONZE} m={0.7} /></group> : null}
                  {right && sling !== undefined && !Number.isNaN(sling) ? <group position={[0, -0.26, 0.02]} rotation={[0, Math.PI / 2, 0]}><Sling a={sling} /></group> : null}
                  {!right && props.shield ? (
                    <group position={[-0.06, -0.15, 0.12]} rotation={[-rx, Math.PI / 2 - 0.3, 0]}>
                      <Cyl r1={0.36} r2={0.36} h={0.05} c={look.scale ? BRONZE : "#8a5a32"} rot={[0, 0, Math.PI / 2]} seg={18} m={look.scale ? 0.6 : 0} />
                      <mesh position={[0.03, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.04, 12]} /><M c={BRONZE_HI} m={0.8} r={0.3} /></mesh>
                    </group>
                  ) : null}
                </group>
              </group>
            );
          })}
          {/* bolsa de pastor e funda na cintura */}
          {props.bag ? (
            <group position={[-0.2, hip + 0.1, 0.05]} rotation={[0, 0, 0.15]}>
              <Box s={[0.14, 0.17, 0.09]} c="#8a6238" rad={0.035} />
              <mesh position={[0.1, 0.25, 0]} rotation={[0, 0, -0.6]}><boxGeometry args={[0.02, 0.6, 0.01]} /><meshStandardMaterial color="#5a3a20" /></mesh>
            </group>
          ) : null}
          {props.javelin ? <group position={[0, hip + 0.35, -0.14]} rotation={[0, 0, 0.9]}><Cyl r1={0.022} r2={0.022} h={1.4} c={BRONZE} m={0.7} rough={0.35} /></group> : null}
          {/* pescoço + cabeça */}
          <Cyl p={[0, hip + 0.62, 0]} r1={0.058} r2={0.065} h={0.12} c={look.skin} />
          <group position={[0, hip + 0.66, 0.01]} rotation={[headR[0] - 0.35 * laugh, headR[1], 0]} scale={1.12}>
            <Head look={look} laugh={laugh} blink={blink} />
          </group>
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ elencos */

export const DAVI: Look = { skin: "#c98f62", hair: "#5a3418", hairStyle: "curly", tunic: "#d8c49a", sash: "#8a5a2a", cloak: "#9a6a3a", sandals: "#6a4428", eyes: "#3a2414" };
export const GOLIAS: Look = { skin: "#b07a52", hair: "#2a1a10", beard: 1, beardColor: "#1e140c", tunic: "#5a3a2a", helmet: "feather", scale: "#b8843e", greaves: true, sash: "#3a2418", sandals: "#4a3020" };
export const SAUL: Look = { skin: "#b9805a", hair: "#3a2a1c", beard: 1, beardColor: "#4a3626", tunic: "#6a2a3a", tunicLong: true, robe: "#5a1f30", cloak: "#c8a040", helmet: "crown", sash: "#c8a040" };
export const ARMOR_SAUL: Look = { ...DAVI, helmet: "bronze", scale: "#a87a42", greaves: true };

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
