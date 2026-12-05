import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BodyWater } from "../AguaSheet";
import { track } from "../data/scenes";
import { FONT } from "../theme";
import { clamp } from "../utils/animation";

// Camada 2D global: régua de profundidade, dia/noite com termômetro, medidor de oxigênio, corpo + dias, selo esquemático.
const stroke = (px: number) => ({ WebkitTextStroke: `${px}px #0b0812`, paintOrder: "stroke fill" }) as const;

const Ruler: React.FC<{ v: number; label: string; top: number }> = ({ v, label, top }) =>
  v < 0.01 ? null : (
    <div style={{ position: "absolute", right: 90, top, opacity: clamp(v, 0, 1), fontFamily: FONT, display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ fontWeight: 900, fontSize: 64, color: "#ffffff", ...stroke(7) }}>{label}</div>
      <div style={{ width: 14, height: 300 * clamp(v, 0, 1), borderRadius: 7, background: "linear-gradient(180deg,#9fd8ff,#1b4f9a)", border: "3px solid #ece6ff" }} />
    </div>
  );

const Thermo: React.FC<{ v: number; t: number }> = ({ v, t }) => {
  if (v < 0.01) return null;
  const k = (t + 1) / 2; // −1 frio … +1 quente
  const hot = t > 0;
  return (
    <div style={{ position: "absolute", left: 90, top: 380, opacity: clamp(v, 0, 1), fontFamily: FONT, textAlign: "center" }}>
      <div style={{ width: 70, height: 300, borderRadius: 35, background: "rgba(11,8,18,0.8)", border: "5px solid #ece6ff", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, height: `${20 + 250 * k}px`, borderRadius: 25, background: hot ? "#ff5a3a" : "#5ab8ff", boxShadow: hot ? "0 0 24px #ff5a3a" : "0 0 24px #5ab8ff" }} />
      </div>
      <div style={{ marginTop: 6, fontWeight: 900, fontSize: 30, color: hot ? "#ff8a6a" : "#9fd8ff", ...stroke(4) }}>{hot ? "QUEIMA" : "CONGELA"}</div>
    </div>
  );
};

const Meter: React.FC<{ v: number; level: number }> = ({ v, level }) =>
  v < 0.01 ? null : (
    <div style={{ position: "absolute", left: 90, right: 90, top: 1120, opacity: clamp(v, 0, 1), fontFamily: FONT, textAlign: "center" }}>
      <div style={{ fontWeight: 900, fontSize: 32, color: "#ffffff", letterSpacing: 2, ...stroke(4) }}>FÁBRICA DE OXIGÊNIO</div>
      <div style={{ margin: "10px auto 0", width: 700, height: 46, borderRadius: 23, background: "rgba(11,8,18,0.8)", border: "4px solid #ece6ff", overflow: "hidden" }}>
        <div style={{ width: `${clamp(level, 0, 1) * 100}%`, height: "100%", background: level > 0.75 ? "#4cff7a" : "#ffb02a", boxShadow: "0 0 20px rgba(76,255,122,0.6)" }} />
      </div>
      <div style={{ marginTop: 6, fontWeight: 900, fontSize: 40, color: level > 0.75 ? "#4cff7a" : "#ffb02a", ...stroke(5) }}>{Math.round(level * 100)}%</div>
    </div>
  );

const Body: React.FC<{ v: number; level: number; days: number; dv: number }> = ({ v, level, days, dv }) =>
  v < 0.01 ? null : (
    <div style={{ position: "absolute", left: 90, top: 330, opacity: clamp(v, 0, 1), fontFamily: FONT, textAlign: "center" }}>
      <BodyWater level={level} size={330} />
      <div style={{ marginTop: 4, fontWeight: 900, fontSize: 44, color: "#9fd8ff", ...stroke(5) }}>{Math.round(level * 100)}% ÁGUA</div>
      {dv > 0.01 ? <div style={{ marginTop: 4, fontWeight: 900, fontSize: 52, color: "#ffb02a", opacity: dv, ...stroke(6) }}>DIA {Math.max(1, Math.min(3, Math.ceil(days)))}</div> : null}
    </div>
  );

const Schematic: React.FC<{ v: number }> = ({ v }) =>
  v < 0.01 ? null : (
    <div style={{ position: "absolute", right: 40, top: 76, opacity: 0.85 * clamp(v, 0, 1), fontFamily: FONT, fontWeight: 800, fontSize: 20, letterSpacing: 3, color: "#ece6ff", padding: "6px 14px", borderRadius: 999, border: "2px solid rgba(236,230,255,0.6)", background: "rgba(11,8,18,0.6)" }}>ESQUEMÁTICO · RELEVO EXAGERADO</div>
  );

export const AguaOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const sun = track("sun.t", f);
  const ph = sun % 1;
  const day = sun > 0.001 ? Math.sin(ph * Math.PI * 2) : 0; // +1 meio-dia, −1 meia-noite
  return (
    <>
      {/* calor do dia e frio da noite */}
      {sun > 0.001 ? <AbsoluteFill style={{ background: day > 0 ? "#ff6a2a" : "#06122e", opacity: day > 0 ? 0.22 * day : 0.55 * -day, mixBlendMode: day > 0 ? "soft-light" : "multiply" }} /> : null}
      <Ruler v={track("ruler.v", f)} label="≈ 3,7 KM" top={420} />
      <Ruler v={track("trench.v", f)} label="11 KM" top={420} />
      <Thermo v={track("thermo.v", f)} t={day} />
      <Meter v={track("o2.v", f)} level={track("o2", f, 1)} />
      <Body v={track("body.v", f)} level={track("body", f)} days={track("days", f)} dv={track("days.v", f)} />
      <Schematic v={track("esq.v", f)} />
    </>
  );
};
