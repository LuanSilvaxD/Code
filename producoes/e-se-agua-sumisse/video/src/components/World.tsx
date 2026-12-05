import { useCurrentFrame } from "remotion";
import { track } from "../data/scenes";
import { clamp } from "../utils/animation";
import { AlgaeDrop, Cloud, DryGlobe, MarsGlobe, OceanSection } from "./Agua";
import { Person } from "./Person";
import { Stars } from "./SpaceScene";

// Três cenários no mesmo lugar, trocados pelas trilhas set.*:
//  GLOBO   — a Terra (molhada → seca → Marte), com Marte entrando ao lado no fim.
//  DIORAMA — o oceano em corte que esvazia; nuvens e Sol por cima; a pessoa no fundo seco.
//  ALGAS   — a lupa com as algas microscópicas.

/** Sol do diorama: arco de leste a oeste; abaixo do horizonte = noite. phase 0..1 por ciclo. */
const DioSun: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0.001) return null;
  const ph = t % 1;
  const a = ph * Math.PI * 2; // 0 = nascendo (leste), 0.25 = meio-dia, 0.5 = pondo
  const x = -Math.cos(a) * 9, y = Math.sin(a) * 6 + 1;
  return (
    <group position={[x, y, -3]}>
      <mesh><sphereGeometry args={[0.6, 24, 16]} /><meshBasicMaterial color="#fff2c0" toneMapped={false} /></mesh>
      <pointLight intensity={y > 0 ? 40 : 0} distance={30} color="#ffd9a0" />
    </group>
  );
};

export const World: React.FC = () => {
  const f = useCurrentFrame();
  const globe = track("set.globe", f) > 0.5, dio = track("set.dio", f) > 0.5, alg = track("set.algae", f) > 0.5;
  const marsIn = track("mars.in", f);
  return (
    <group>
      {globe || alg ? <Stars count={1200} radius={240} frame={f} /> : null}
      {globe ? (
        <group>
          <DryGlobe f={f} dry={track("globe.dry", f)} mars={track("globe.mars", f)} clouds={track("globe.clouds", f, 1)} />
          {marsIn > 0.01 ? <group position={[1.55, 0.35 - 0.4 * (1 - marsIn), -0.6]} scale={marsIn}><MarsGlobe f={f} r={0.53} /></group> : null}
        </group>
      ) : null}
      {dio ? (
        <group>
          <OceanSection f={f} level={track("sea.level", f, 1)} river={track("river", f, 1)} wilt={track("wilt", f)} />
          {[[-4.5, 3.0, -0.8, 1], [0.5, 3.4, -1.2, 2], [4.2, 2.8, -0.6, 3]].map(([x, y, z, sd], i) => (
            <group key={i} position={[x + Math.sin(f / 80 + i) * 0.3, y, z]} scale={1.2}><Cloud k={track("clouds", f, 1)} seed={sd} /></group>
          ))}
          <DioSun t={track("sun.t", f)} />
          {track("person", f) > 0.5 ? <Person frame={f} position={[1.4, -2.42, 1.1]} rotY={0.4} scale={0.32} seed={4} /> : null}
        </group>
      ) : null}
      {alg ? <AlgaeDrop f={f} algae={clamp(track("algae", f, 1), 0, 1)} /> : null}
    </group>
  );
};
