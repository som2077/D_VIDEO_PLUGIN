// Small, clean lower-third horror captions avoiding the dark phone reflection.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import wordsData from "./words.json";
import { FPS, T_CUT } from "./story";

type Word = { w: string; s: number; e: number };
type HlKind = "none" | "red" | "amber";
type Chunk = { words: (Word & { hl: HlKind })[]; s: number; e: number };

const WORDS: Word[] = wordsData as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

const RED_PHRASES: string[][] = [
  ["don't", "look", "behind", "you"],
  ["one", "extra", "step"],
];

const AMBER_PHRASES: string[][] = [
  ["left", "shoulder"],
];

function buildChunks(words: Word[]): Chunk[] {
  const hl: HlKind[] = new Array(words.length).fill("none");
  const nw = words.map((x) => norm(x.w));
  const mark = (list: string[][], kind: HlKind) => {
    for (let i = 0; i < words.length; i++) {
      for (const ph of list) {
        if (i + ph.length <= words.length && ph.every((p, k) => nw[i + k] === p)) {
          for (let k = 0; k < ph.length; k++) hl[i + k] = kind;
        }
      }
    }
  };
  mark(RED_PHRASES, "red");
  mark(AMBER_PHRASES, "amber");

  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    let len = 1;
    const isHl = hl[i] !== "none";
    const maxLen = isHl ? 4 : 4;
    while (len < maxLen && i + len < words.length) {
      const gap = words[i + len].s - words[i + len - 1].e;
      if (gap > 0.16) break;
      const nxtHl = hl[i + len] !== "none";
      if (nxtHl !== isHl) break;
      // Keep lines compact (<= 22 chars) for clean lower-third reading
      const chars = words.slice(i, i + len + 1).map((x) => x.w).join(" ").length;
      if (!isHl && chars > 22) break;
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
  if (t >= T_CUT) return null;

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
        paddingBottom: 225,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          rowGap: 8,
          columnGap: 16,
          maxWidth: 880,
          padding: "0 40px",
          textAlign: "center",
          fontFamily: "'Noto Sans', 'Liberation Sans', system-ui, sans-serif",
          fontWeight: 700,
          fontSize: 46,
          lineHeight: 1.24,
          letterSpacing: "0.01em",
        }}
      >
        {active.words.map((w, k) => {
          const spoken = t >= w.s - 0.02 && t <= w.e + 0.05;
          const color =
            w.hl === "red"
              ? "#ff4a4a"
              : w.hl === "amber"
                ? "#ffb347"
                : spoken
                  ? "#ffffff"
                  : "#d8dee9";
          const shadow =
            w.hl === "red"
              ? "0 2px 12px rgba(255, 45, 45, 0.55), 0 3px 6px rgba(0, 0, 0, 0.95)"
              : w.hl === "amber"
                ? "0 2px 12px rgba(255, 165, 50, 0.50), 0 3px 6px rgba(0, 0, 0, 0.95)"
                : "0 3px 8px rgba(0, 0, 0, 0.95)";
          return (
            <span
              key={k}
              style={{
                color,
                display: "inline-block",
                transform: spoken ? "scale(1.04)" : "scale(1.0)",
                WebkitTextStroke: "4px #04060a",
                paintOrder: "stroke fill",
                textShadow: shadow,
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
