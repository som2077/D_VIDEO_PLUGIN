// Bold vertical Shorts captions highlighting $0, no story missions, doubled my money, and $4,850.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import wordsData from "./words.json";
import { FPS } from "./story";

type Word = { w: string; s: number; e: number };
type Chunk = { words: (Word & { hl: string | null })[]; s: number; e: number };

const WORDS: Word[] = wordsData as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, "");

const PHRASES: { seq: string[]; col: string }[] = [
  { seq: ["$0"], col: "#52f7ff" },
  { seq: ["$4850"], col: "#24e07a" },
  { seq: ["$850"], col: "#ffd23f" },
  { seq: ["no", "main", "story", "missions"], col: "#ff4d6d" },
  { seq: ["single", "mission"], col: "#ff4d6d" },
  { seq: ["armored", "truck", "hits"], col: "#ffd23f" },
  { seq: ["doubled", "my", "money"], col: "#24e07a" },
  { seq: ["3star", "police", "chase"], col: "#ff4d6d" },
];

function buildChunks(words: Word[]): Chunk[] {
  const hl: (string | null)[] = new Array(words.length).fill(null);
  const nw = words.map((x) => norm(x.w));
  for (let i = 0; i < words.length; i++) {
    for (const ph of PHRASES) {
      if (i + ph.seq.length <= words.length && ph.seq.every((p, k) => nw[i + k] === p)) {
        for (let k = 0; k < ph.seq.length; k++) hl[i + k] = ph.col;
      }
    }
  }
  const out: Chunk[] = [];
  let i = 0;
  while (i < words.length) {
    let len = 1;
    const isHl = hl[i] !== null;
    const maxLen = isHl ? 4 : 3;
    while (len < maxLen && i + len < words.length) {
      const gap = words[i + len].s - words[i + len - 1].e;
      if (gap > 0.16) break;
      if ((hl[i + len] !== null) !== isHl) break;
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
          gap: "12px 28px",
          maxWidth: 920,
          padding: "0 40px",
          textAlign: "center",
          fontFamily: "'Arial Black', 'Impact', system-ui, sans-serif",
          fontWeight: 900,
          fontSize: 62,
          lineHeight: 1.14,
          letterSpacing: "0.02em",
          textTransform: "uppercase",
        }}
      >
        {active.words.map((w, k) => {
          const spoken = t >= w.s - 0.02 && t <= w.e + 0.06;
          const color = w.hl ?? "#ffffff";
          return (
            <span
              key={k}
              style={{
                color,
                display: "inline-block",
                transform: spoken ? "scale(1.08)" : "scale(1.0)",
                WebkitTextStroke: "8px #140d18",
                paintOrder: "stroke fill",
                textShadow: w.hl
                  ? `0 5px 0 #140d18, 0 0 20px ${w.hl}88`
                  : "0 5px 0 #140d18, 0 8px 18px rgba(0,0,0,0.55)",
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
