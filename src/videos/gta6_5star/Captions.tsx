// Bold GTA 6 YouTube Shorts captions: white base with red & yellow highlights on 5-star, zero prep, alleys, and 1:14.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import wordsData from "./words.json";
import { FPS } from "./story";

type Word = { w: string; s: number; e: number };
type HlKind = "none" | "red" | "yellow";
type Chunk = { words: (Word & { hl: HlKind })[]; s: number; e: number };

const WORDS: Word[] = wordsData as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9:]/g, "");

const RED_PHRASES: string[][] = [
  ["5star"],
  ["star", "five"],
  ["tactical", "units"],
  ["armored", "trucks"],
  ["deadend"],
  ["boxed", "me", "in"],
];

const YELLOW_PHRASES: string[][] = [
  ["zero", "prep"],
  ["1:14"],
  ["30", "seconds"],
  ["narrow", "alleys"],
  ["alleys"],
  ["oneminute"],
  ["fastest", "car"],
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
  mark(YELLOW_PHRASES, "yellow");
  mark(RED_PHRASES, "red");

  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    let len = 1;
    const isHl = hl[i] !== "none";
    const maxLen = isHl ? 4 : 3;
    while (len < maxLen && i + len < words.length) {
      const gap = words[i + len].s - words[i + len - 1].e;
      if (gap > 0.16) break;
      const nxtHl = hl[i + len] !== "none";
      if (nxtHl !== isHl) break;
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
        paddingBottom: 280,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          rowGap: 14,
          columnGap: 30,
          maxWidth: 960,
          padding: "0 32px",
          textAlign: "center",
          fontFamily: "'Arial Black', 'Impact', system-ui, sans-serif",
          fontWeight: 900,
          fontSize: 58,
          lineHeight: 1.16,
          letterSpacing: "0.02em",
          textTransform: "uppercase",
        }}
      >
        {active.words.map((w, k) => {
          const spoken = t >= w.s - 0.02 && t <= w.e + 0.06;
          const color = w.hl === "red" ? "#ff3b4a" : w.hl === "yellow" ? "#ffd23f" : "#ffffff";
          const glow =
            w.hl === "red"
              ? "0 5px 0 #140d18, 0 0 20px rgba(255, 48, 64, 0.65)"
              : w.hl === "yellow"
                ? "0 5px 0 #140d18, 0 0 18px rgba(255, 210, 63, 0.6)"
                : "0 5px 0 #140d18, 0 8px 18px rgba(0,0,0,0.55)";
          return (
            <span
              key={k}
              style={{
                color,
                display: "inline-block",
                padding: "0 4px",
                transform: spoken ? "scale(1.07)" : "scale(1.0)",
                WebkitTextStroke: "7px #140d18",
                paintOrder: "stroke fill",
                textShadow: glow,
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
