// Clean Circle-Zoom Callouts projected onto NPC hands/phones + Experiment Phase Pill Badge.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { overlayAt } from "./story";

export const CalloutOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const { badge, callouts } = overlayAt(f);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Top-center Experiment Test Pill */}
      {badge && (
        <div
          style={{
            position: "absolute",
            top: 86,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              background: "rgba(18, 20, 32, 0.82)",
              border: "3px solid rgba(92, 242, 255, 0.85)",
              borderRadius: 999,
              padding: "10px 28px",
              boxShadow: "0 8px 22px rgba(0, 0, 0, 0.35)",
            }}
          >
            <span
              style={{
                fontFamily: "'Arial Black', system-ui, sans-serif",
                fontWeight: 900,
                fontSize: 28,
                letterSpacing: "0.08em",
                color: "#ffffff",
                WebkitTextStroke: "2px #140d18",
                paintOrder: "stroke fill",
              }}
            >
              {badge}
            </span>
          </div>
        </div>
      )}

      {/* Circle-Zoom Callouts tracked onto NPC phones in 2D screen space */}
      {callouts.map((c) => {
        const s = 0.65 + 0.35 * c.pop;
        const pulse = 1 + 0.04 * Math.sin(f * 0.35);
        const r = c.radius;
        const labelAbove = c.y > 360;
        return (
          <div
            key={c.id}
            style={{
              position: "absolute",
              left: c.x - r,
              top: c.y - r,
              width: r * 2,
              height: r * 2,
              transform: `scale(${s * pulse})`,
              opacity: c.pop,
            }}
          >
            {/* Outer crisp callout ring */}
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                border: `5px solid ${c.color}`,
                background: "rgba(92, 242, 255, 0.12)",
                boxShadow: `0 0 18px ${c.color}, 0 0 0 3px #140d18, inset 0 0 12px rgba(255,255,255,0.22)`,
              }}
            />
            {/* Label tag anchored cleanly above or below the ring */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                ...(labelAbove ? { bottom: r * 2 + 10 } : { top: r * 2 + 10 }),
                transform: "translateX(-50%)",
                whiteSpace: "nowrap",
                background: "#140d18",
                border: `3px solid ${c.color}`,
                borderRadius: 10,
                padding: "4px 14px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.45)",
              }}
            >
              <span
                style={{
                  fontFamily: "'Arial Black', system-ui, sans-serif",
                  fontWeight: 900,
                  fontSize: 22,
                  letterSpacing: "0.05em",
                  color: c.color,
                }}
              >
                {c.label}
              </span>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
