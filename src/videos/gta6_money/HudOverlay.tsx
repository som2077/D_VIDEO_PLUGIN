// Live First-Hour Money Challenge HUD: TIME LEFT (1:00:00 -> 00:00) top-left, CASH ($0 -> $4,850) top-right,
// NO STORY MISSIONS lock badge, 3-Star Wanted Alert during police setback, and bold green $4,850 final lock.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import {
  FPS, clamp01, smooth,
  T_FLASH, T_STORE_START, T_PAST_850, T_TRUCK_START, T_TRUCK_HIT, T_DOUBLED, T_CHASE_START, T_LAST_RUN, T_BUZZER,
} from "./story";

const fmtClock = (secsLeft: number) => {
  const s = Math.max(0, Math.round(secsLeft));
  if (s >= 3600) return "1:00:00";
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
};

const fmtCash = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export const HudOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;

  // 1) Compute challenge clock (seconds remaining out of 3600)
  let secsLeft = 3600;
  let stageLabel = "HOUR 1 CHALLENGE";
  if (t < T_FLASH) {
    secsLeft = 3600 * (1 - smooth(t / 4.8));
    stageLabel = "0 → $4,850";
  } else if (t < T_STORE_START) {
    secsLeft = 3600;
    stageLabel = "NO STORY MISSIONS";
  } else if (t < T_TRUCK_START) {
    // 60:00 -> 45:00 (first 15 min)
    const u = clamp01((t - T_STORE_START) / (T_TRUCK_START - T_STORE_START));
    secsLeft = 3600 - u * 900;
    stageLabel = "PETTY CASH GRIND";
  } else if (t < T_CHASE_START) {
    // 35:00 -> 22:00 (minute 25 -> minute 38)
    const u = clamp01((t - T_TRUCK_START) / (T_CHASE_START - T_TRUCK_START));
    secsLeft = 2100 - u * 780;
    stageLabel = "ARMORED TRUCKS";
  } else if (t < T_LAST_RUN) {
    // 22:00 -> 10:00 (12-minute police setback!)
    const u = clamp01((t - T_CHASE_START) / (T_LAST_RUN - T_CHASE_START));
    secsLeft = 1320 - u * 720;
    stageLabel = "3-STAR SETBACK (-12m)";
  } else if (t < T_BUZZER) {
    // 10:00 -> 00:00
    const u = clamp01((t - T_LAST_RUN) / (T_BUZZER - T_LAST_RUN));
    secsLeft = 600 * (1 - u);
    stageLabel = "FINAL SPRINT";
  } else {
    secsLeft = 0;
    stageLabel = "TIME'S UP!";
  }

  // 2) Compute live cash counter
  let cash = 0;
  let cashCol = "#24e07a";
  let cashGlow = false;
  if (t < T_FLASH) {
    // Hook spin-up $0 -> $4,850 by t=4.3s
    const u = smooth((t - 1.35) / 3.05);
    cash = Math.round(u * 4850);
    cashCol = u > 0.9 ? "#24e07a" : "#ffd23f";
    cashGlow = u > 0.9;
  } else if (t < T_STORE_START) {
    cash = 0;
    cashCol = "#ffffff";
  } else if (t < T_TRUCK_START) {
    const u = smooth((t - T_STORE_START) / (T_PAST_850 - T_STORE_START + 0.5));
    cash = Math.round(u * 875);
    cashCol = "#ffd23f";
  } else if (t < T_CHASE_START) {
    const pre = 875 + smooth((t - T_TRUCK_START) / (T_TRUCK_HIT - T_TRUCK_START)) * 1045;
    const spike = t >= T_TRUCK_HIT ? smooth((t - T_TRUCK_HIT) / (T_DOUBLED - T_TRUCK_HIT + 0.8)) * 2230 : 0;
    cash = Math.round(pre + spike);
    cashCol = t >= T_TRUCK_HIT ? "#24e07a" : "#ffd23f";
    cashGlow = t >= T_TRUCK_HIT;
  } else if (t < T_LAST_RUN) {
    // Frozen during 12-min chase!
    cash = 4150;
    cashCol = "#ff4d6d";
  } else if (t < T_BUZZER) {
    const u = smooth((t - T_LAST_RUN) / (T_BUZZER - T_LAST_RUN));
    cash = Math.round(4150 + u * 700);
    cashCol = "#24e07a";
  } else {
    cash = 4850;
    cashCol = "#24e07a";
    cashGlow = true;
  }

  const inChase = t >= T_CHASE_START && t < T_LAST_RUN;
  const sirenCol = Math.floor(t * 7) % 2 === 0 ? "#ff2e4c" : "#2e8bff";
  const buzzerLocked = t >= T_BUZZER;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: "'Arial Black', 'Impact', system-ui, sans-serif" }}>
      {/* Top Pinned HUD: TIME LEFT (left) & CASH (right) */}
      <div
        style={{
          position: "absolute",
          top: 64,
          left: 40,
          right: 40,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
        }}
      >
        {/* Top-Left TIME LEFT */}
        <div
          style={{
            background: inChase ? "rgba(120, 14, 34, 0.90)" : buzzerLocked ? "rgba(14, 108, 56, 0.92)" : "rgba(16, 20, 32, 0.88)",
            border: `4px solid ${inChase ? sirenCol : buzzerLocked ? "#24e07a" : "#52f7ff"}`,
            borderRadius: 18,
            padding: "12px 20px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
            minWidth: 270,
          }}
        >
          <div style={{ color: inChase ? "#ffd23f" : buzzerLocked ? "#a8ffcf" : "#52f7ff", fontSize: 18, letterSpacing: "0.08em" }}>
            {stageLabel}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 2 }}>
            <span style={{ color: "rgba(255,255,255,0.68)", fontSize: 20 }}>TIME</span>
            <span style={{ color: "#ffffff", fontSize: 42, lineHeight: 1.0, fontVariantNumeric: "tabular-nums" }}>
              {fmtClock(secsLeft)}
            </span>
          </div>
          {t >= T_FLASH && t < T_STORE_START && (
            <div
              style={{
                marginTop: 6,
                background: "#ff2e4c",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: 8,
                fontSize: 17,
                display: "inline-block",
              }}
            >
              MISSIONS: LOCKED ✕
            </div>
          )}
        </div>

        {/* Top-Right CASH COUNTER */}
        <div
          style={{
            background: buzzerLocked ? "rgba(14, 108, 56, 0.94)" : "rgba(16, 20, 32, 0.88)",
            border: `4px solid ${cashCol}`,
            borderRadius: 18,
            padding: "12px 22px",
            boxShadow: cashGlow ? `0 8px 28px ${cashCol}66` : "0 8px 24px rgba(0,0,0,0.55)",
            textAlign: "right",
            minWidth: 250,
          }}
        >
          <div style={{ color: "rgba(255,255,255,0.72)", fontSize: 18, letterSpacing: "0.08em" }}>
            {buzzerLocked ? "FINAL CASH ✓" : inChase ? "CASH STALLED" : "CASH"}
          </div>
          <div
            style={{
              color: cashCol,
              fontSize: 48,
              lineHeight: 1.02,
              fontVariantNumeric: "tabular-nums",
              textShadow: "0 4px 0 #140d18",
            }}
          >
            {fmtCash(cash)}
          </div>
        </div>
      </div>

      {/* 3-Star Wanted Badge during Police Setback */}
      {inChase && (
        <div
          style={{
            position: "absolute",
            top: 208,
            right: 40,
            background: "rgba(14, 18, 28, 0.88)",
            border: `3px solid ${sirenCol}`,
            borderRadius: 14,
            padding: "8px 16px",
            color: "#ffffff",
            fontSize: 28,
            letterSpacing: "0.14em",
            boxShadow: `0 0 18px ${sirenCol}88`,
          }}
        >
          ★★★ CHASE
        </div>
      )}
    </AbsoluteFill>
  );
};
