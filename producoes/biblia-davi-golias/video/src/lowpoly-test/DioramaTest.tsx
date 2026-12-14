/**
 * Cena de teste: aplica 100% das regras do SKILL.md.
 * Grande = ilha-diorama + montanha; médio = árvores, pinheiros, rochas, casa; pequeno = pedrinhas, arbustos, ondas.
 * Registre em Root.tsx:
 *   <Composition id="LowpolyTest" component={DioramaTest} durationInFrames={150} fps={30} width={1080} height={1920} />
 */
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { ConeGeometry, Vector3 } from "three";
import { Atmosphere, Cloud, DioramaLights, facet, gradientColors, IslandBase, Matte, PALETTES, Pine, rng, Rock, Tree, Water } from "./lowpoly";

const P = PALETTES.porDoSol;

const Mountain: React.FC<{ position: [number, number, number]; h: number; r: number; seed: number }> = ({ position, h, r, seed }) => {
  const geo = useMemo(
    () => gradientColors(facet(new ConeGeometry(r, h, 9, 5), seed, 0.14, "radial", 0.9), [[0, "#6b5a6e"], [0.55, "#8a7480"], [0.8, "#b59aa0"], [0.9, "#f3ece8"], [1, "#ffffff"]], { seed, jitter: 0.05 }),
    [h, r, seed],
  );
  return <mesh geometry={geo} position={[position[0], position[1] + h / 2, position[2]]} castShadow receiveShadow><Matte /></mesh>;
};

const House: React.FC<{ position: [number, number, number]; rot?: number }> = ({ position, rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.9, 0.9]} /><meshStandardMaterial flatShading color="#e8d6bf" roughness={0.88} metalness={0} /></mesh>
    <mesh position={[0, 1.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.95, 0.6, 4]} /><meshStandardMaterial flatShading color="#b0574a" roughness={0.8} metalness={0} /></mesh>
    <mesh position={[0, 0.3, 0.451]}><planeGeometry args={[0.26, 0.5]} /><meshStandardMaterial color="#5a3d2e" roughness={0.9} metalness={0} /></mesh>
    <mesh position={[0.32, 0.58, 0.451]}><planeGeometry args={[0.2, 0.2]} /><meshStandardMaterial color="#ffd690" emissive="#ffb84d" emissiveIntensity={0.8} roughness={0.2} metalness={0} /></mesh>
  </group>
);

/** Microdetalhes: pedrinhas e arbustos espalhados de forma determinística, fora da água e da casa. */
const Scatter: React.FC = () => {
  const items = useMemo(() => {
    const r = rng(99);
    const out: { kind: "pebble" | "bush"; p: [number, number, number]; s: number; seed: number }[] = [];
    while (out.length < 34) {
      const a = r() * Math.PI * 2, d = 1.2 + r() * 4.3;
      const p = new Vector3(Math.cos(a) * d, 0, Math.sin(a) * d);
      if (Math.hypot(p.x - 1.6, p.z - 1.3) < 1.7) continue; // lago
      if (Math.hypot(p.x + 1.4, p.z - 0.2) < 1.0) continue; // casa
      out.push({ kind: r() < 0.55 ? "pebble" : "bush", p: [p.x, 0.12, p.z], s: 0.08 + r() * 0.12, seed: 200 + out.length });
    }
    return out;
  }, []);
  return (
    <>
      {items.map((it, i) =>
        it.kind === "pebble" ? (
          <Rock key={i} seed={it.seed} size={it.s} position={it.p} />
        ) : (
          <Rock key={i} seed={it.seed} size={it.s * 1.8} flat={0.75} position={it.p} stops={[[0, "#3f6b3a"], [1, "#7aa255"]]} />
        ),
      )}
    </>
  );
};

export const DioramaTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  // órbita lenta de 18° em torno da maquete (FOV 34°, câmera alta = leitura de diorama)
  const ang = interpolate(frame, [0, durationInFrames], [-0.35, -0.05]);
  const R = 34;
  const cam = new Vector3(Math.sin(ang) * R, 15, Math.cos(ang) * R);
  return (
    <AbsoluteFill style={{ backgroundColor: P.bg }}>
      <ThreeCanvas width={width} height={height} shadows="soft" gl={{ antialias: true }} camera={{ fov: 34, near: 0.5, far: 200, position: [cam.x, cam.y, cam.z] }}>
        <CamRig pos={cam} />
        <Atmosphere color={P.bg} density={0.016} />
        <DioramaLights sky={P.sky} ground={P.ground} sun={P.sun} rim={P.rim} elevationDeg={42} azimuthDeg={40} extent={9} />
        <group position={[0, -1.2, 0]}>
          {/* GRANDE */}
          <IslandBase seed={4} radius={6} depth={2.8} relief={0.5} />
          <Mountain position={[-2.2, 0, -3]} h={5.2} r={2.4} seed={11} />
          <Mountain position={[0.6, 0, -3.6]} h={3.6} r={1.9} seed={12} />
          {/* MÉDIO */}
          <Tree seed={1} height={2.6} position={[2.9, 0.2, -1.2]} />
          <Tree seed={2} height={2.1} position={[-3.6, 0.2, 1.8]} />
          <Tree seed={5} height={1.8} position={[3.8, 0.2, 2.6]} />
          <Pine seed={3} height={2.6} position={[-4.2, 0.2, -1.2]} />
          <Pine seed={6} height={2.0} position={[-0.4, 0.3, -1.6]} />
          <Rock seed={7} size={0.7} position={[0.1, 0.3, 2.9]} />
          <Rock seed={8} size={0.45} position={[2.9, 0.25, 0.1]} />
          <House position={[-1.4, 0.25, 0.2]} rot={0.5} />
          <Water size={3} seg={14} position={[1.6, 0.18, 1.3]} amp={0.03} />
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
  camera.lookAt(0, -1.2, 0);
  return null;
};
