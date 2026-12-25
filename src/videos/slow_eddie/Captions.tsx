// Viral Shorts captions overlay: bold white sans-serif with black outline at lower-middle,
// highlighting the exact requested phrases in yellow/orange (#ffd23f / #ff9e2c).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import wordsData from "./words.json";
import { FPS } from "./story";

type Word = { w: string; s: number; e: number };
type Chunk = { words: (Word & { hl: boolean })[]; s: number; e: number };

const WORDS: Word[] = wordsData as Word[];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Exact highlight phrases requested by user:
// "never draw first", "Slow Eddie", "face down in the dirt" (script has "face-down in the dirt"), "stares at your hand", "react on its own"
const PHRASES: string[][] = [
  ["never", "draw", "first"],
  ["slow", "eddie"],
  ["facedown", "in", "the", "dirt"],
  ["face", "down", "in", "the", "dirt"],
  ["stares", "at", "your", "hand"],
  ["react", "on", "its", "own"],
];

function buildChunks(words: Word[]): Chunk[] {
  const hl = new Array(words.length).fill(false);
  const nw = words.map((x) => norm(x.w));
  for (let i = 0; i < words.length; i++) {
    for (const ph of PHRASES) {
      if (i + ph.length <= words.length && ph.every((p, k) => nw[i + k] === p)) {
        for (let k = 0; k < ph.length; k++) hl[i + k] = true;
      }
    }
  }

  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    // Keep highlighted phrase intact (up to 4 words) or normal 2-3 word chunks; split on big pauses (> 0.16s)
    let len = 1;
    const isHl = hl[i];
    const maxLen = isHl ? 4 : 3;
    while (len < maxLen && i + len < words.length) {
      const gap = words[i + len].s - words[i + len - 1].e;
      if (gap > 0.16) break;
      if (hl[i + len] !== isHl && !isHl) break; // start new chunk cleanly when a highlighted phrase begins
      if (isHl && !hl[i + len]) break;
      len++;
    }
    const slice = words.slice(i, i + len).map((w, k) => ({ ...w, hl: hl[i + k] }));
    out.push({ words: slice, s: slice[0].s, e: slice[slice.length - 1].e });
    i += len;
  }
  return out;
}

const CHUNKS = buildChunks(WORDS);

export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const active = CHUNKS.find((c, idx) => {
    const nextS = idx + 1 < CHUNKS.length ? CHUNKS[idx + 1].s : c.e + 0.35;
    return t >= c.s - 0.03 && t < Math.min(c.e + 0.18, nextS - 0.01);
  });
  if (!active) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 295,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "12px 24px",
          maxWidth: 900,
          padding: "0 40px",
          textAlign: "center",
          fontFamily: "'Arial Black', 'Impact', system-ui, sans-serif",
          fontWeight: 900,
          fontSize: 64,
          lineHeight: 1.14,
          letterSpacing: "0.02em",
          textTransform: "uppercase",
        }}
      >
        {active.words.map((w, k) => {
          const spoken = t >= w.s - 0.02 && t <= w.e + 0.06;
          const color = w.hl ? "#ffd23f" : "#ffffff";
          return (
            <span
              key={k}
              style={{
                color,
                display: "inline-block",
                transform: spoken ? "scale(1.07)" : "scale(1.0)",
                WebkitTextStroke: "8px #140d18",
                paintOrder: "stroke fill",
                textShadow: w.hl
                  ? "0 5px 0 #140d18, 0 0 18px rgba(255, 165, 38, 0.55)"
                  : "0 5px 0 #140d18, 0 8px 18px rgba(0,0,0,0.55)",
              }}
            >
              {w.w.replace("-", " ")}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
