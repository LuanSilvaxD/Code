/**
 * Cena de teste: aplica 100% das regras do SKILL.md (seções 1–7).
 *  - GRANDE: ilha em corte (grama/terra/rocha) + montanhas · MÉDIO: árvores, pinheiros, casa, rochas ·
 *    PEQUENO: pedrinhas, arbustos, ondas no lago.
 *  - HERO: árvore ancestral + fogueira no terço direito/inferior, com mais detalhe e luz local.
 *  - Tudo aterrado com islandHeight(); sombra cobre a ilha inteira; ~35% de área limpa (lago + campo).
 * Registre em Root.tsx:
 *   <Composition id="LowpolyTest" component={DioramaTest} durationInFrames={150} fps={30} width={1080} height={1920} />
 */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, Vector3 } from "three";
import {
  Atmosphere, Campfire, Cloud, DioramaLights, facet, gradientColors, IslandBase, islandHeight, Matte, PALETTES, Pine, rng, Rock, Tree, Water,
} from "./lowpoly";

const P = PALETTES.porDoSol;
const ISLAND = { seed: 4, radius: 6, relief: 0.55 };
/** Aterramento: Y exato do terreno em (x, z) − afundamento opcional para não "pousar" na quina. */
const at = (x: number, z: number, sink = 0.04): [number, number, number] => [x, islandHeight(x, z, ISLAND) - sink, z];

const Mountain: React.FC<{ x: number; z: number; h: number; r: number; seed: number }> = ({ x, z, h, r, seed }) => {
  const geo = useMemo(
    () => gradientColors(facet(new ConeGeometry(r, h, 9, 5), seed, 0.14, "radial", 0.9), [[0, "#6b5a6e"], [0.55, "#8a7480"], [0.8, "#b59aa0"], [0.9, "#f3ece8"], [1, "#ffffff"]], { seed, jitter: 0.05 }),
    [h, r, seed],
  );
  const y = islandHeight(x, z, ISLAND);
  return <mesh geometry={geo} position={[x, y + h / 2 - 0.15, z]} castShadow receiveShadow><Matte /></mesh>;
};

const House: React.FC<{ x: number; z: number; rot?: number }> = ({ x, z, rot = 0 }) => (
  <group position={at(x, z, 0.02)} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.9, 0.9]} /><meshStandardMaterial flatShading color="#e8d6bf" roughness={0.88} metalness={0} /></mesh>
    <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.95, 0.6, 4]} /><meshStandardMaterial flatShading color="#b0574a" roughness={0.8} metalness={0} /></mesh>
    <mesh position={[0, 0.3, 0.451]}><planeGeometry args={[0.26, 0.5]} /><meshStandardMaterial color="#5a3d2e" roughness={0.9} metalness={0} /></mesh>
    <mesh position={[0.32, 0.58, 0.451]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial color="#ffd690" emissive="#ffb84d" emissiveIntensity={1.4} roughness={0.2} metalness={0} /></mesh>
    <pointLight position={[0.32, 0.58, 0.8]} color="#ffb860" intensity={1.6} distance={2.5} decay={2} />
  </group>
);

/** HERO: árvore ancestral — tronco largo com raízes, copa de 8 blocos, mais subdivisão que o entorno. */
const AncientTree: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const parts = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 8 }, (_, i) => ({
      geo: gradientColors(facet(new IcosahedronGeometry(1, 2), 700 + i, 0.16), [[0, "#3d5f36"], [0.5, "#6b9447"], [1, "#b9cf6e"]], { seed: i, jitter: 0.05 }),
      p: [(r() - 0.5) * 2.0, 0.3 + r() * 1.0, (r() - 0.5) * 1.6] as [number, number, number],
      s: 0.7 + r() * 0.5,
    }));
  }, []);
  const trunk = useMemo(() => gradientColors(facet(new CylinderGeometry(0.22, 0.42, 2.2, 8, 4), 71, 0.1), [[0, "#3e2b20"], [1, "#6b4b33"]], { seed: 71 }), []);
  const roots = useMemo(() => [0, 1, 2, 3, 4].map((i) => facet(new ConeGeometry(0.12, 0.9, 5, 2), 90 + i, 0.12)), []);
  const t = frame / fps;
  return (
    <group position={at(x, z, 0.08)}>
      <mesh geometry={trunk} position={[0, 1.1, 0]} castShadow receiveShadow><Matte /></mesh>
      {roots.map((g, i) => {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        return <mesh key={i} geometry={g} position={[Math.cos(a) * 0.38, 0.12, Math.sin(a) * 0.38]} rotation={[Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]} castShadow><meshStandardMaterial flatShading color="#4a3426" roughness={0.9} metalness={0} /></mesh>;
      })}
      <group position={[0, 2.5, 0]} rotation={[Math.sin(t * 0.8) * 0.02, 0, Math.cos(t * 0.7) * 0.02]}>
        {parts.map((pt, i) => <mesh key={i} geometry={pt.geo} position={pt.p} scale={pt.s} castShadow receiveShadow><Matte /></mesh>)}
      </group>
    </group>
  );
};

/** Microdetalhes agrupados (não espalhados por igual) → deixa área de respiro. */
const Scatter: React.FC = () => {
  const items = useMemo(() => {
    const r = rng(99);
    const clusters: [number, number][] = [[2.3, 2.4], [-3.3, 1.0], [-1.0, -2.4], [3.6, -1.6]];
    const out: { bush: boolean; x: number; z: number; s: number; seed: number }[] = [];
    clusters.forEach(([cx, cz], ci) => {
      for (let k = 0; k < 6; k++) {
        const a = r() * Math.PI * 2, d = r() * 0.8;
        out.push({ bush: r() < 0.5, x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, s: 0.08 + r() * 0.1, seed: 200 + ci * 10 + k });
      }
    });
    return out;
  }, []);
  return (
    <>
      {items.map((it, i) => (
        <Rock key={i} seed={it.seed} size={it.bush ? it.s * 1.8 : it.s} flat={it.bush ? 0.75 : 0.62} position={at(it.x, it.z, 0.03)} stops={it.bush ? [[0, "#3f6b3a"], [1, "#7aa255"]] : undefined} />
      ))}
    </>
  );
};

export const DioramaTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const ang = interpolate(frame, [0, durationInFrames], [-0.35, -0.05]);
  const R = 34;
  const cam = new Vector3(Math.sin(ang) * R, 7, Math.cos(ang) * R);
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true }} camera={{ fov: 34, near: 0.5, far: 200, position: [cam.x, cam.y, cam.z] }}>
        <CamRig pos={cam} />
        <Atmosphere color={P.bg} density={0.016} />
        {/* sombra: extent = raio + margem para as montanhas → engloba 100% do diorama */}
        <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} elevationDeg={42} azimuthDeg={40} extent={ISLAND.radius + 2.5} />
        <group position={[0, -1.2, 0]}>
          {/* GRANDE */}
          <IslandBase {...ISLAND} depth={4.2} />
          <Mountain x={-2.4} z={-3.2} h={5.2} r={2.2} seed={11} />
          <Mountain x={0.2} z={-3.9} h={3.6} r={1.7} seed={12} />
          {/* HERO (terço direito) */}
          <AncientTree x={2.6} z={0.6} />
          <Campfire position={at(2.7, 2.5, 0)} scale={1.1} />
          {/* MÉDIO */}
          <Tree seed={2} height={1.9} position={at(-3.6, 1.8)} />
          <Pine seed={3} height={2.4} position={at(-4.2, -1.0)} />
          <Pine seed={6} height={1.9} position={at(-1.0, -1.9)} />
          <Rock seed={7} size={0.6} position={at(-0.3, 3.4)} />
          <House x={-1.8} z={0.3} rot={0.5} />
          {/* respiro: lago + campo aberto na frente */}
          <Water size={2.8} seg={14} position={[0.4, islandHeight(0.4, 1.6, ISLAND) + 0.06, 1.6]} amp={0.025} />
          {/* PEQUENO */}
          <Scatter />
        </group>
        <Cloud seed={1} size={1.2} position={[-3, 6.2, -6]} />
        <Cloud seed={2} size={1.0} position={[3.2, 5.4, -4]} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Posiciona a câmera a cada frame (determinístico, sem relógio). */
const CamRig: React.FC<{ pos: Vector3 }> = ({ pos }) => {
  const camera = useThree((st) => st.camera);
  camera.position.copy(pos);
  camera.lookAt(0, -0.6, 0);
  return null;
};
