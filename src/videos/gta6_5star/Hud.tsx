// Live GTA 6 Challenge HUD: Top-center stopwatch timer, Top-right 5-Star Wanted Level, Red/Blue alert pulse & BUSTED stamp.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { hudAt } from "./story";

const StarIcon: React.FC<{ filled: boolean; hot: boolean; scale?: number; color?: string }> = ({
  filled,
  hot,
  scale = 1,
  color = "#ffffff",
}) => (
  <svg
    width={48}
    height={48}
    viewBox="0 0 24 24"
    style={{
      transform: `scale(${scale})`,
      filter: filled
        ? hot
          ? "drop-shadow(0 0 10px rgba(255, 68, 68, 0.95)) drop-shadow(0 3px 0 #140d18)"
          : "drop-shadow(0 3px 0 #140d18)"
        : "drop-shadow(0 2px 0 #140d18)",
    }}
  >
    <path
      d="M12 2.2l2.92 6.08 6.68.92-4.86 4.68 1.18 6.64L12 17.34l-5.92 3.18 1.18-6.64L2.4 9.2l6.68-.92L12 2.2z"
      fill={filled ? color : "rgba(25, 22, 34, 0.55)"}
      stroke="#140d18"
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  </svg>
);

export const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const h = hudAt(f);

  // Police strobe alternation at 5 stars
  const strobeRed = Math.floor(f / 5) % 2 === 0;
  const star5Active = h.stars === 5;
  const starFlashColor = star5Active ? (strobeRed ? "#ffd23f" : "#ffffff") : "#ffffff";

  const timerColor = h.locked ? "#ffd23f" : "#ffffff";
  const borderGlow = h.locked
    ? "rgba(255, 210, 63, 0.92)"
    : star5Active
      ? strobeRed
        ? "rgba(255, 58, 72, 0.88)"
        : "rgba(56, 148, 255, 0.88)"
      : "rgba(255, 255, 255, 0.45)";

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Subtle 5-Star Police Siren Edge Pulse */}
      {star5Active && (
        <AbsoluteFill
          style={{
            boxShadow: strobeRed
              ? "inset 0 0 90px rgba(255, 36, 56, 0.22)"
              : "inset 0 0 90px rgba(42, 132, 255, 0.22)",
          }}
        />
      )}

      {/* Top Bar: Live Stopwatch Timer (Top-Center) & Wanted Stars (Top-Right) */}
      <div
        style={{
          position: "absolute",
          top: 78,
          left: 36,
          right: 36,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        {/* Top-Center Large Stopwatch Timer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            background: "rgba(14, 14, 24, 0.80)",
            border: `4px solid ${borderGlow}`,
            borderRadius: 22,
            padding: "10px 30px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            transform: h.locked && !h.coldOpen && f < 1084 ? `scale(${1 + 0.08 * Math.max(0, 1 - (f - 1066) / 14)})` : "scale(1)",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: h.locked ? "#ffd23f" : strobeRed ? "#ff3848" : "#3a94ff",
              boxShadow: `0 0 12px ${h.locked ? "#ffd23f" : "#ff3848"}`,
            }}
          />
          <span
            style={{
              fontFamily: "'Courier New', 'JetBrains Mono', monospace",
              fontWeight: 900,
              fontSize: 58,
              lineHeight: 1,
              letterSpacing: "0.06em",
              color: timerColor,
              WebkitTextStroke: "3px #140d18",
              paintOrder: "stroke fill",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {h.timeText}
          </span>
        </div>

        {/* 5-Star Wanted Level Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "rgba(14, 14, 24, 0.65)",
            borderRadius: 16,
            padding: "6px 18px",
            border: "2px solid rgba(255,255,255,0.18)",
          }}
        >
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = n <= h.stars;
            const isFifth = n === 5;
            const burst = isFifth ? 1 + h.star5Burst * 0.45 : 1;
            const col = isFifth && filled ? starFlashColor : filled ? "#ffffff" : "#404050";
            return <StarIcon key={n} filled={filled} hot={isFifth && filled} scale={burst} color={col} />;
          })}
        </div>
      </div>

      {/* BUSTED / BOXED IN Impact Stamp on Climax Freeze */}
      {h.busted && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "rgba(22, 12, 20, 0.86)",
              border: "4px solid #ff3848",
              borderRadius: 16,
              padding: "8px 28px",
              transform: `rotate(-2.5deg) scale(${f < 1072 ? 1 + 0.14 * Math.max(0, 1 - (f - 1054) / 14) : 1})`,
              boxShadow: "0 10px 28px rgba(0,0,0,0.6)",
            }}
          >
            <span
              style={{
                fontFamily: "'Arial Black', 'Impact', sans-serif",
                fontWeight: 900,
                fontSize: 52,
                letterSpacing: "0.08em",
                color: "#ff3848",
                WebkitTextStroke: "5px #140d18",
                paintOrder: "stroke fill",
              }}
            >
              BUSTED • 01:14
            </span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
