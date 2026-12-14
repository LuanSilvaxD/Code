/**
 * Cena de teste: aplica 100% das regras do SKILL.md (seções 1–7).
 *  - GRANDE: ilha em corte (grama/terra/rocha) + montanhas · MÉDIO: árvores, pinheiros, casa, rochas ·
 *    PEQUENO: pedrinhas, arbustos, ondas no lago.
 *  - HERO: árvore ancestral + fogueira no terço direito/inferior, com mais detalhe e luz local.
 *  - Tudo aterrado com islandHeight(); sombra cobre a ilha inteira; ~35% de área limpa (lago + campo).
 *  - v3: montanhas assimétricas com neve ondulada, céu em gradiente, lago escavado com margem de areia,
 *    luz de recorte atrás, casa com chaminé/fumaça, degrau, cerca e caminho de pedras até a água.
 * Registre em Root.tsx:
 *   <Composition id="LowpolyTest" component={DioramaTest} durationInFrames={150} fps={30} width={1080} height={1920} />
 */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry, Vector3 } from "three";
import {
  Atmosphere, basinWaterLevel, Campfire, Cloud, Cottage, DioramaLights, facet, gradientColors, IslandBase, islandHeight, Matte, Mountain, PALETTES, Pine, rng, Rock, Tree, Water,
} from "./lowpoly";

const P = PALETTES.porDoSol;
const LAKE = { x: 0.3, z: 1.8, r: 1.75, depth: 0.34 };
const ISLAND = { seed: 4, radius: 6, relief: 0.55, basins: [LAKE] };
const groundAt = (x: number, z: number) => islandHeight(x, z, ISLAND);
/** Aterramento: Y exato do terreno em (x, z) − afundamento opcional para não "pousar" na quina. */
const at = (x: number, z: number, sink = 0.04): [number, number, number] => [x, islandHeight(x, z, ISLAND) - sink, z];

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
        <Atmosphere color={P.bg} zenith={P.zenith} mid={P.mid} density={0.016} />
        {/* sombra: extent = raio + margem para as montanhas → engloba 100% do diorama */}
        <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} rimIntensity={0.9} elevationDeg={42} azimuthDeg={40} extent={ISLAND.radius + 2.5} />
        <group position={[0, -1.2, 0]}>
          {/* GRANDE */}
          <IslandBase {...ISLAND} depth={4.2} />
          <Mountain seed={11} height={5.2} radius={2.3} position={at(-2.4, -3.2, 0.15)} peak={[0.7, 0.3]} />
          <Mountain seed={12} height={3.5} radius={1.8} position={at(0.3, -3.9, 0.15)} peak={[-0.5, 0.2]} snowline={0.8} />
          {/* HERO (terço direito) */}
          <AncientTree x={2.6} z={0.6} />
          <Campfire position={at(2.7, 2.5, 0)} scale={1.1} />
          {/* MÉDIO */}
          <Tree seed={2} height={1.9} position={at(-3.6, 1.8)} />
          <Pine seed={3} height={2.4} position={at(-4.2, -1.0)} />
          <Pine seed={6} height={1.9} position={at(-1.0, -1.9)} />
          <Rock seed={7} size={0.5} position={at(-2.6, 3.0)} />
          <Cottage x={-1.9} z={0.2} rot={0.5} groundAt={groundAt} pathTo={[-1.05, 1.2]} />
          {/* respiro: lago + campo aberto na frente */}
          <Water size={LAKE.r * 2 * 0.9} seg={14} position={[LAKE.x, basinWaterLevel(LAKE, ISLAND), LAKE.z]} amp={0.02} />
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
