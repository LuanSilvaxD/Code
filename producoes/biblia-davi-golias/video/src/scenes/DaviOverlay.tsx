import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BRAND } from "../brand";
import { GW, T } from "../components/World";
import { FONT } from "../theme";
import { clamp, EASE } from "../utils/animation";
import { SCENE_FRAMES, VO_KEYS } from "../utils/timing";

// Textos sobre a cena de "Davi e Golias" (dourado, contorno escuro), amarrados às palavras da narração.
const SE = (k: (typeof VO_KEYS)[number]) => SCENE_FRAMES[VO_KEYS.indexOf(k)].from + SCENE_FRAMES[VO_KEYS.indexOf(k)].durationInFrames;
const win = (f: number, a: number, b: number, fade = 8) => clamp(Math.min((f - a) / fade, (b - f) / fade), 0, 1);
const stroke = (px: number) => ({ WebkitTextStroke: `${px}px #140c08`, paintOrder: "stroke fill" }) as const;
const { accent, cream, light } = BRAND.colors;

const Pill: React.FC<{ text: string }> = ({ text }) => (
  <span style={{ display: "inline-block", padding: "8px 24px", borderRadius: 999, background: "rgba(20,12,8,0.72)", border: `2px solid ${accent}`, color: light, fontFamily: FONT, fontWeight: 800, fontSize: 32, letterSpacing: 3 }}>{text}</span>
);

export const DaviOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const ruler = win(f, GW("s2", 5) + 6, GW("s2", 9) + 10);
  const armor = win(f, GW("s2", 12), SE("s2") - 2);
  const name = win(f, GW("s3", 3), SE("s3") - 2);
  const stonesOn = win(f, GW("s4", 16) - 4, SE("s4") - 2);
  const quote = win(f, GW("s5", 12), SE("s5") - 2, 10);
  const ref = win(f, GW("s7", 12), SE("s7") + 30, 12);
  const pop = (a: number) => EASE.out(clamp((f - a) / 10, 0, 1));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      {ruler > 0 ? (
        <div style={{ position: "absolute", left: 100, top: 1060, textAlign: "left", opacity: ruler, scale: String(0.85 + 0.15 * pop(GW("s2", 5) + 6)) }}>
          <div style={{ fontWeight: 900, fontSize: 120, color: accent, lineHeight: 1, ...stroke(10) }}>≈ 2,9 M</div>
          <div style={{ fontWeight: 800, fontSize: 34, color: cream, marginTop: 8, ...stroke(5) }}>(TEXTO HEBRAICO)</div>
        </div>
      ) : null}
      {armor > 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", opacity: armor, scale: String(0.85 + 0.15 * pop(GW("s2", 12))) }}>
          <div style={{ fontWeight: 800, fontSize: 40, color: cream, letterSpacing: 3, ...stroke(6) }}>ARMADURA DE BRONZE</div>
          <div style={{ fontWeight: 900, fontSize: 130, color: accent, lineHeight: 1.05, ...stroke(11) }}>≈ 57 KG</div>
        </div>
      ) : null}
      {name > 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", opacity: name }}>
          <div style={{ fontWeight: 900, fontSize: 170, color: cream, letterSpacing: 8, lineHeight: 1, scale: String(0.8 + 0.2 * pop(GW("s3", 3))), ...stroke(12) }}>DAVI</div>
          <div style={{ marginTop: 14 }}><Pill text="JOVEM PASTOR" /></div>
        </div>
      ) : null}
      {stonesOn > 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 400, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: stonesOn }}>
          <div style={{ fontWeight: 900, fontSize: 56, color: cream, letterSpacing: 3, ...stroke(7) }}>5 PEDRAS LISAS</div>
          <div style={{ display: "flex", gap: 22 }}>
            {[0, 1, 2, 3, 4].map((i) => {
              const k = pop(GW("s4", 16) + i * 4);
              return <div key={i} style={{ width: 64, height: 48, borderRadius: "50%", background: k > 0 ? `radial-gradient(circle at 35% 30%, #fff6e0, #cfc4ac 45%, #8a7e6a)` : "rgba(255,255,255,0.12)", border: `3px solid ${k > 0 ? accent : "rgba(255,244,220,0.4)"}`, scale: String(0.6 + 0.4 * k), boxShadow: k > 0 ? `0 0 ${24 * k}px ${accent}` : "none" }} />;
            })}
          </div>
        </div>
      ) : null}
      {quote > 0 ? (
        <div style={{ position: "absolute", left: 80, right: 80, top: 330, textAlign: "center", opacity: quote, translate: `0px ${(1 - quote) * 20}px` }}>
          <div style={{ fontWeight: 900, fontSize: 92, color: cream, lineHeight: 1.04, ...stroke(9) }}>“EU VOU EM NOME DO <span style={{ color: accent }}>SENHOR</span>”</div>
          <div style={{ marginTop: 18 }}><Pill text="1 SAMUEL 17:45" /></div>
        </div>
      ) : null}
      {ref > 0 ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 420, textAlign: "center", opacity: ref }}>
          <div style={{ fontWeight: 800, fontSize: 40, color: light, letterSpacing: 6, ...stroke(5) }}>LEIA NA BÍBLIA</div>
          <div style={{ fontWeight: 900, fontSize: 150, color: accent, lineHeight: 1.05, scale: String(0.85 + 0.15 * pop(GW("s7", 12))), ...stroke(12) }}>1 SAMUEL 17</div>
        </div>
      ) : null}
      {/* clarão dourado do impacto */}
      {f >= T.impact() && f < T.impact() + 10 ? <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, #fff6e0 0%, ${accent}aa 30%, transparent 70%)`, opacity: interpolate(f, [T.impact(), T.impact() + 10], [0.9, 0]) }} /> : null}
    </AbsoluteFill>
  );
};
