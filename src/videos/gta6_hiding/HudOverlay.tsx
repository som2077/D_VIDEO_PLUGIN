// GTA 6 Tactical Experiment HUD: Wanted Stars (with blinking-out animation), SPOT 1/2/3 Status Badges, 0/3 -> ? & 1/3 WORKED Scoreboards, and Minimap Vision Cones.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  FPS, clamp01,
  T_SPOT1_START, T_FAN_OUT, T_CHECK_CORNERS, T_SPOT1_BUSTED,
  T_SPOT2_START, T_CHOPPER, T_SPOT2_SPOTTED,
  T_SPOT3_START, T_BOOTS_ABOVE, T_FLASHLIGHT_WATER, T_STARS_BLINK, T_SPOT3_ESCAPED,
  T_CAR_TEASE,
} from "./story";

const StarIcon: React.FC<{ lit: boolean; flashCol: string }> = ({ lit, flashCol }) => (
  <svg width="46" height="46" viewBox="0 0 24 24" style={{ filter: lit ? `drop-shadow(0 0 10px ${flashCol})` : "none" }}>
    <path
      d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"
      fill={lit ? "#ffffff" : "rgba(255,255,255,0.16)"}
      stroke="#140d18"
      strokeWidth="1.6"
    />
  </svg>
);

export const HudOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;

  // Wanted Stars state
  const showStars = t < T_SPOT3_ESCAPED + 0.45;
  const blinking = t >= T_STARS_BLINK && t < T_SPOT3_ESCAPED;
  const starsFade = t >= T_SPOT3_ESCAPED ? Math.max(0, 1 - (t - T_SPOT3_ESCAPED) / 0.4) : 1;
  const starBlinkOn = !blinking || Math.sin((t - T_STARS_BLINK) * 16) > 0;
  const sirenCol = Math.floor(t * 6) % 2 === 0 ? "#ff2e4c" : "#2e8bff";

  // Spot badge & status computation
  let badgeTitle = "EXPERIMENT";
  let badgeSub = "0/3 → ?";
  let badgeBg = "rgba(18, 22, 34, 0.86)";
  let badgeBorder = "#ffd23f";
  let mark = "";
  let timerText = "";

  if (f < 164) {
    badgeTitle = f < 35 ? "SPOT 1" : f < 70 ? "SPOT 2" : f < 108 ? "SPOT 3" : "3 SPOTS";
    badgeSub = "0/3 → ?";
    badgeBorder = "#52f7ff";
  } else if (t < T_SPOT1_START) {
    badgeTitle = "3 SPOTS TESTED";
    badgeSub = "0/3 → ?";
    badgeBorder = "#ffd23f";
  } else if (t < T_SPOT2_START) {
    badgeTitle = "SPOT 1";
    const busted = t >= T_SPOT1_BUSTED;
    badgeSub = busted ? "BUSTED" : "ALLEY DUMPSTER";
    badgeBorder = busted ? "#ff2e4c" : "#ffd23f";
    badgeBg = busted ? "rgba(138, 16, 36, 0.92)" : "rgba(18, 22, 34, 0.86)";
    mark = busted ? "✕" : "";
    const elapsed = clamp01((t - 8.43) / (T_SPOT1_BUSTED - 8.43)) * 11.0;
    timerText = `${elapsed.toFixed(1)}s`;
  } else if (t < T_SPOT3_START) {
    badgeTitle = "SPOT 2";
    const spotted = t >= T_SPOT2_SPOTTED;
    badgeSub = spotted ? "SPOTTED" : "ROOFTOP LEDGE";
    badgeBorder = spotted ? "#ff2e4c" : "#ffd23f";
    badgeBg = spotted ? "rgba(138, 16, 36, 0.92)" : "rgba(18, 22, 34, 0.86)";
    mark = spotted ? "✕" : "";
  } else if (t < 41.33) {
    badgeTitle = "SPOT 3";
    const escaped = t >= T_SPOT3_ESCAPED;
    badgeSub = escaped ? "ESCAPED" : blinking ? "STARS CLEARING..." : "DOCK CRAWLSPACE";
    badgeBorder = escaped ? "#24e07a" : blinking ? "#52f7ff" : "#ffd23f";
    badgeBg = escaped ? "rgba(14, 110, 58, 0.92)" : "rgba(18, 22, 34, 0.86)";
    mark = escaped ? "✓" : "";
  } else {
    badgeTitle = "FINAL RESULT";
    badgeSub = "1/3 WORKED";
    badgeBorder = "#24e07a";
    badgeBg = "rgba(14, 110, 58, 0.92)";
    mark = "✓";
  }

  // Minimap radar visibility (active during Spots 1, 2, 3)
  const showRadar = t >= T_SPOT1_START && t < T_SPOT3_ESCAPED + 0.3;
  const radarFlashBorder = t >= T_STARS_BLINK ? (starBlinkOn ? "#52f7ff" : "rgba(255,255,255,0.25)") : sirenCol;

  // Radar cone rotation / distance based on Spot
  let c1Deg = 20;
  let c1Dist = 38;
  let c1Col = "rgba(255, 220, 90, 0.45)";
  let c2Deg = -45;
  let c2Dist = 42;
  let c2Col = "rgba(255, 65, 90, 0.42)";

  if (t >= T_SPOT1_START && t < T_SPOT2_START) {
    const fanU = clamp01((t - T_FAN_OUT) / 2.2);
    const chkU = clamp01((t - T_CHECK_CORNERS) / 1.0);
    c1Dist = 52 - fanU * 22 - chkU * 14;
    c1Deg = t >= T_SPOT1_BUSTED ? 175 : 155 + Math.sin(t * 2.5) * 35;
    c1Col = t >= T_SPOT1_BUSTED ? "rgba(255, 46, 76, 0.72)" : "rgba(255, 210, 63, 0.55)";
    c2Dist = 56 - fanU * 18;
    c2Deg = -140 + Math.sin(t * 2.1) * 25;
  } else if (t >= T_SPOT2_START && t < T_SPOT3_START) {
    const chU = clamp01((t - T_CHOPPER) / 1.4);
    c1Dist = 54 - chU * 38;
    c1Deg = t >= T_SPOT2_SPOTTED ? 180 : 120 + Math.sin(t * 3.4) * 55;
    c1Col = t >= T_SPOT2_SPOTTED ? "rgba(255, 46, 76, 0.72)" : "rgba(82, 247, 255, 0.50)";
    c2Dist = 56;
    c2Deg = (t * 60) % 360;
    c2Col = "rgba(46, 139, 255, 0.38)";
  } else if (t >= T_SPOT3_START) {
    c1Dist = 34;
    c1Deg = 25 + Math.sin(t * 2.2) * 40;
    c1Col = t >= T_STARS_BLINK ? "rgba(82, 247, 255, 0.30)" : "rgba(255, 210, 63, 0.45)";
    c2Dist = 38;
    c2Deg = -35 + Math.cos(t * 1.9) * 35;
    c2Col = t >= T_STARS_BLINK ? "rgba(82, 247, 255, 0.25)" : "rgba(46, 139, 255, 0.40)";
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: "'Arial Black', 'Impact', system-ui, sans-serif" }}>
      {/* Top Bar: Left Experiment Badge + Right 3-Star Wanted Level */}
      <div
        style={{
          position: "absolute",
          top: 66,
          left: 42,
          right: 42,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        {/* Left Scoreboard / Spot Badge */}
        <div
          style={{
            background: badgeBg,
            border: `4px solid ${badgeBorder}`,
            borderRadius: 18,
            padding: "12px 22px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: badgeBorder, fontSize: 22, letterSpacing: "0.08em" }}>{badgeTitle}</span>
            {timerText && (
              <span style={{ color: "#ffffff", fontSize: 22, background: "rgba(0,0,0,0.45)", padding: "2px 10px", borderRadius: 8 }}>
                {timerText}
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: "#ffffff", fontSize: 38, lineHeight: 1.05, letterSpacing: "0.02em" }}>{badgeSub}</span>
            {mark && (
              <span
                style={{
                  color: "#ffffff",
                  background: badgeBorder,
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                }}
              >
                {mark}
              </span>
            )}
          </div>

          {/* 3-Spot Tracker Row in Hook & Final Outro */}
          {(f < 164 || t >= 41.33) && (
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              {[
                { n: "1", st: t >= 41.33 ? "fail" : f < 35 ? "active" : "idle" },
                { n: "2", st: t >= 41.33 ? "fail" : f >= 35 && f < 70 ? "active" : "idle" },
                { n: "3", st: t >= 41.33 ? "win" : f >= 70 && f < 108 ? "active" : "idle" },
              ].map((s) => (
                <div
                  key={s.n}
                  style={{
                    padding: "4px 12px",
                    borderRadius: 8,
                    fontSize: 20,
                    background:
                      s.st === "win" ? "#24e07a" : s.st === "fail" ? "#ff2e4c" : s.st === "active" ? "#52f7ff" : "rgba(255,255,255,0.16)",
                    color: s.st === "active" || s.st === "win" ? "#11141c" : "#ffffff",
                  }}
                >
                  {s.n} {s.st === "win" ? "✓" : s.st === "fail" ? "✕" : ""}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 3-Star Wanted HUD */}
        {showStars && (
          <div
            style={{
              opacity: starsFade,
              background: "rgba(15, 18, 28, 0.78)",
              border: `3px solid ${starBlinkOn ? sirenCol : "rgba(255,255,255,0.22)"}`,
              borderRadius: 16,
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 8px 20px rgba(0,0,0,0.5)",
            }}
          >
            <StarIcon lit={starBlinkOn} flashCol={sirenCol} />
            <StarIcon lit={starBlinkOn} flashCol={sirenCol} />
            <StarIcon lit={starBlinkOn} flashCol={sirenCol} />
          </div>
        )}
      </div>

      {/* Bottom-Left GTA Minimap Radar with Sweeping Vision Cones */}
      {showRadar && (
        <div
          style={{
            position: "absolute",
            left: 42,
            bottom: 430,
            width: 176,
            height: 176,
            borderRadius: 24,
            background: "rgba(14, 19, 30, 0.84)",
            border: `5px solid ${radarFlashBorder}`,
            boxShadow: "0 10px 26px rgba(0,0,0,0.6)",
            overflow: "hidden",
          }}
        >
          <svg width="176" height="176" viewBox="0 0 176 176">
            {/* Radar grid */}
            <line x1="88" y1="0" x2="88" y2="176" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            <line x1="0" y1="88" x2="176" y2="88" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
            <circle cx="88" cy="88" r="44" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />

            {/* Enemy 1 Vision Cone */}
            <g transform={`translate(88, ${88 - c1Dist}) rotate(${c1Deg})`}>
              <polygon points="0,0 -30,-74 30,-74" fill={c1Col} />
              <circle cx="0" cy="0" r="7" fill="#ff2e4c" stroke="#140d18" strokeWidth="2" />
            </g>

            {/* Enemy 2 Vision Cone */}
            <g transform={`translate(${88 + 22}, ${88 - c2Dist + 16}) rotate(${c2Deg})`}>
              <polygon points="0,0 -26,-64 26,-64" fill={c2Col} />
              <circle cx="0" cy="0" r="6" fill="#2e8bff" stroke="#140d18" strokeWidth="2" />
            </g>

            {/* Player Arrow at Center */}
            <polygon points="88,76 78,98 88,93 98,98" fill="#52f7ff" stroke="#140d18" strokeWidth="2.5" />
          </svg>
          {t >= T_BOOTS_ABOVE && t < T_SPOT3_ESCAPED && (
            <div
              style={{
                position: "absolute",
                bottom: 6,
                left: 0,
                right: 0,
                textAlign: "center",
                fontSize: 14,
                color: t >= T_FLASHLIGHT_WATER ? "#52f7ff" : "#ffd23f",
                letterSpacing: "0.06em",
              }}
            >
              {t >= T_STARS_BLINK ? "LOSING HEAT" : "HIDDEN BELOW"}
            </div>
          )}
        </div>
      )}

      {/* Next Challenge Pill on Car Tease */}
      {t >= T_CAR_TEASE && (
        <div
          style={{
            position: "absolute",
            right: 42,
            top: 76,
            background: "rgba(18, 22, 34, 0.88)",
            border: "4px solid #ff388c",
            borderRadius: 16,
            padding: "10px 20px",
            color: "#ffffff",
            fontSize: 24,
            letterSpacing: "0.04em",
            boxShadow: "0 8px 20px rgba(0,0,0,0.5)",
          }}
        >
          NEXT: FASTEST CAR →
        </div>
      )}
    </AbsoluteFill>
  );
};
