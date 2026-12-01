import type { LessonBlock } from "./types";

/* Visual lessons: animated, on-brand graphics that play beside every lesson
   video, in step with what Laura and Esther are saying.

   Where the graphics come from: the approved written steps of the lesson
   itself. Each step that follows a video (a heading, a set of icon cards, a
   journey of steps, a contrast, a quote…) becomes one animated scene, so the
   graphics never say anything the lesson does not. A lesson can also carry
   hand-made scenes for one recording (see HAND_MADE), which take priority.

   Timing: each scene's key words are looked for in the video's
   auto-generated transcript, in order, and the scene is pinned to the
   moment they are spoken. Scenes whose words are not found are spaced
   between their neighbours. */

export type VisualTemplate =
  | "intro"
  | "keyIdea"
  | "orbit"
  | "journey"
  | "ladder"
  | "split"
  | "flip"
  | "quote"
  | "breath"
  | "yourTurn";

/** The drawn illustration behind a key idea. */
export type VisualMotif = "leaf" | "ripple" | "pair" | "wave";

export interface VisualItem {
  /** courseIcon name (lucide). */
  icon?: string;
  title: string;
  body?: string;
  lines?: string[];
}

export interface VisualScene {
  id: string;
  template: VisualTemplate;
  motif?: VisualMotif;
  icon?: string;
  /** Extra words spoken in the video when this scene should appear. */
  cue?: string;
  /** Estimated start time in seconds, used when the words are not found. */
  approx: number;
  /** Short label for the chapter chips and for Reflections context. */
  label: string;
  eyebrow?: string;
  title: string;
  body?: string;
  items?: VisualItem[];
  /** ladder: which rung is lit (0 = top). */
  highlight?: number;
  /** yourTurn: the one-tap opener offered in Reflections. */
  reflectPrompt?: string;
}

const LADDER_RUNGS: VisualItem[] = [
  { icon: "sun", title: "Ventral", body: "Connection, curiosity and flexible thinking" },
  { icon: "zap", title: "Sympathetic", body: "Energy mobilised to protect you" },
  { icon: "battery-low", title: "Dorsal", body: "Shutdown or disconnection" },
];

/* Module 2, Part 2 — The Ladder, Neuroception and Co-Regulation. */
const MODULE2_PART2: VisualScene[] = [
  {
    id: "three-ideas",
    template: "orbit",
    approx: 0,
    label: "Three ideas",
    eyebrow: "Going a little deeper",
    title: "Three ideas from Polyvagal Theory",
    items: [
      { icon: "arrow-up-down", title: "Hierarchy", body: "The nervous system ladder" },
      { icon: "eye", title: "Neuroception", body: "How your body detects cues" },
      { icon: "hand-heart", title: "Co-regulation", body: "How we help each other settle" },
    ],
  },
  {
    id: "ladder",
    template: "ladder",
    cue: "ladder",
    approx: 35,
    label: "The ladder",
    eyebrow: "Hierarchy",
    title: "Your nervous system as a ladder",
    items: LADDER_RUNGS,
  },
  {
    id: "ladder-ventral",
    template: "ladder",
    cue: "ventral",
    approx: 55,
    label: "Ventral",
    eyebrow: "Hierarchy · the top",
    title: "Ventral",
    body: "Greater access to connection, curiosity and flexible thinking.",
    items: LADDER_RUNGS,
    highlight: 0,
  },
  {
    id: "ladder-sympathetic",
    template: "ladder",
    cue: "sympathetic",
    approx: 80,
    label: "Sympathetic",
    eyebrow: "Hierarchy · the middle",
    title: "Sympathetic",
    body: "If your nervous system detects enough threat, your body mobilises energy to protect you.",
    items: LADDER_RUNGS,
    highlight: 1,
  },
  {
    id: "ladder-dorsal",
    template: "ladder",
    cue: "dorsal",
    approx: 105,
    label: "Dorsal",
    eyebrow: "Hierarchy · the bottom",
    title: "Dorsal",
    body: "If that feels overwhelming or just too much, you may move further down towards shutdown or disconnection.",
    items: LADDER_RUNGS,
    highlight: 2,
  },
  {
    id: "where-am-i",
    template: "keyIdea",
    motif: "wave",
    cue: "right now",
    approx: 135,
    label: "Where am I?",
    eyebrow: "A question to carry with you",
    title: "Where am I on my ladder right now?",
    body: "We move up and down many times a day. The goal is not to stay at the top, but to find our way back towards connection.",
  },
  {
    id: "neuroception",
    template: "orbit",
    cue: "neuroception",
    approx: 165,
    label: "Neuroception",
    eyebrow: "Neuroception",
    title: "Your body is always reading cues",
    items: [
      { icon: "heart", title: "Inside", body: "Tired, in pain, hungry or already stressed" },
      { icon: "house", title: "Outside", body: "Noise, somewhere unfamiliar, too many demands" },
      { icon: "users", title: "Between", body: "Tone of voice, facial expression, silence" },
    ],
  },
  {
    id: "i-am-fine",
    template: "flip",
    cue: "tone of voice",
    approx: 200,
    label: "“I am fine”",
    eyebrow: "Why between matters",
    title: "Words and cues can say different things",
    items: [
      { title: "What you consciously hear", body: "“I am fine.”" },
      { title: "What your nervous system may notice first", body: "A face, a tone or a posture that says something very different." },
    ],
  },
  {
    id: "co-regulation",
    template: "keyIdea",
    motif: "pair",
    cue: "co-regulation",
    approx: 235,
    label: "Co-regulation",
    eyebrow: "Co-regulation",
    title: "We do not regulate entirely on our own",
    body: "A calm voice, a warm expression, someone listening without judgement: our nervous systems help each other settle.",
  },
  {
    id: "support-not-responsibility",
    template: "split",
    cue: "responsib",
    approx: 275,
    label: "Support",
    eyebrow: "An important difference",
    title: "Support, not responsibility",
    items: [
      { icon: "hand-heart", title: "Support", lines: ["Allowing your partner to help you settle"] },
      { icon: "anchor", title: "Not responsibility", lines: ["Expecting your partner to regulate you for you"] },
    ],
  },
  {
    id: "breathing-together",
    template: "breath",
    cue: "breath",
    approx: 310,
    label: "Breathe",
    eyebrow: "Breathing together",
    title: "In for six, out for eight",
    body: "Slow and comfortable matters more than the numbers.",
  },
  {
    id: "your-turn",
    template: "yourTurn",
    approx: 345,
    label: "Your turn",
    eyebrow: "Your turn",
    title: "Where are you on your ladder right now?",
    body: "Take a moment before you continue. You can explore it with Reflections if you would like to.",
    reflectPrompt: "I would like to think about where I am on my ladder right now.",
  },
];

/* Hand-made scenes, keyed by the exact recording they were made for. If
   that video is ever replaced, the lesson falls back to generated scenes. */
const HAND_MADE: Record<string, VisualScene[]> = {
  HKsmxL00OgX8Bnj9CjsWv2ip02yaVuPYfWCvsRizqoMRg: MODULE2_PART2,
};

/* ── Generated scenes ─────────────────────────────────────────────────── */

function firstSentence(text: string | undefined, max = 150): string | undefined {
  if (!text) return undefined;
  const flat = text
    .split("\n")
    .filter((line) => !line.startsWith("- "))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (!flat) return undefined;
  const match = flat.match(/^.*?[.!?](?=\s|$)/);
  let sentence = match ? match[0] : flat;
  if (sentence.length > max) {
    sentence = sentence.slice(0, max).replace(/\s+\S*$/, "") + "…";
  }
  return sentence;
}

function shortLabel(text: string): string {
  const clean = text.replace(/(:|\s[—–-]\s).*$/, "").trim() || text;
  const words = clean.split(/\s+/);
  return words.length > 3 ? words.slice(0, 3).join(" ") + "…" : clean;
}

const EXERCISE_KINDS = new Set([
  "journal",
  "sharedJournal",
  "quiz",
  "checkin",
  "worksheet",
  "pairedReflection",
  "tapChoice",
]);

const KEY_MOTIFS: VisualMotif[] = ["leaf", "ripple", "wave"];

/* Turn the written steps that follow a video into animated scenes. */
function generateScenes(
  blocks: LessonBlock[],
  videoIndex: number,
  videoTitle: string,
  duration: number
): VisualScene[] {
  type Draft = Omit<VisualScene, "approx" | "id">;
  const drafts: Draft[] = [];
  let exerciseTitle: string | null = null;
  let keyCount = 0;

  for (let i = videoIndex + 1; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.kind === "video") break;
    if (EXERCISE_KINDS.has(block.kind)) {
      if (!exerciseTitle && "title" in block) exerciseTitle = block.title;
      continue;
    }
    switch (block.kind) {
      case "prose":
        if (!block.heading) break;
        drafts.push({
          template: "keyIdea",
          motif: KEY_MOTIFS[keyCount++ % KEY_MOTIFS.length],
          label: shortLabel(block.heading),
          title: block.heading,
          body: firstSentence(block.body),
        });
        break;
      case "callout":
        drafts.push({
          template: "keyIdea",
          motif: "ripple",
          icon: block.icon,
          label: shortLabel(block.title),
          title: block.title,
          body: firstSentence(block.body),
        });
        break;
      case "quote":
        drafts.push({
          template: "quote",
          label: "A thought",
          title: block.text,
          body: block.attribution,
        });
        break;
      case "iconCards":
      case "accordion": {
        const items = block.items.map((item) => ({
          icon: item.icon,
          title: item.title,
          body: firstSentence(item.body, 110),
        }));
        // Large sets become two scenes so each stays readable.
        const chunks = items.length > 6 ? [items.slice(0, Math.ceil(items.length / 2)), items.slice(Math.ceil(items.length / 2))] : [items];
        chunks.forEach((chunk, n) => {
          if (chunk.length < 2) return;
          drafts.push({
            template: "orbit",
            label: shortLabel(block.heading ?? chunk[0].title),
            eyebrow: chunks.length > 1 ? `Part ${n + 1} of ${chunks.length}` : undefined,
            title: block.heading ?? "Ideas to hold",
            items: chunk,
          });
        });
        break;
      }
      case "flow":
        if (block.steps.length < 2) break;
        drafts.push({
          template: "journey",
          label: shortLabel(block.heading ?? block.steps[0].title),
          title: block.heading ?? "Step by step",
          items: block.steps.slice(0, 6).map((step) => ({
            icon: step.icon,
            title: step.title,
            body: firstSentence(step.body, 110),
          })),
        });
        break;
      case "contrast":
        drafts.push({
          template: "split",
          label: shortLabel(block.heading ?? block.columns[0].label),
          title: block.heading ?? `${block.columns[0].label} and ${block.columns[1].label}`,
          items: block.columns.map((column) => ({
            icon: column.icon,
            title: column.label,
            lines: column.items.slice(0, 3),
          })),
        });
        break;
      case "flipCards":
        block.items.slice(0, 2).forEach((card) => {
          drafts.push({
            template: "flip",
            label: shortLabel(block.heading ?? card.frontLabel ?? "Two sides"),
            eyebrow: "Two sides",
            title: block.heading ?? "Two Sides of One Moment",
            items: [
              { title: card.frontLabel ?? "One side", body: firstSentence(card.front, 160) },
              { title: card.backLabel ?? "The other side", body: firstSentence(card.back, 160) },
            ],
          });
        });
        break;
      default:
        break;
    }
  }

  // Signposts to the next lesson are not part of what the video explains.
  const SIGNPOST = /^(next|that is the end|coming up)\b/i;
  for (let i = drafts.length - 1; i >= 0; i--) {
    if (SIGNPOST.test(drafts[i].title.trim())) drafts.splice(i, 1);
  }
  if (drafts.length === 0) return [];

  // Keep a calm pace: no more than one graphic every fourteen seconds or
  // so. When a lesson has more written steps than that, the plain text
  // ideas give way first, thinned evenly through the video.
  const most = Math.max(3, Math.floor(duration / 14) - 1);
  while (drafts.length > most) {
    const plain = drafts
      .map((d, i) => (d.template === "keyIdea" && !d.icon ? i : -1))
      .filter((i) => i >= 0);
    const pool = plain.length ? plain : drafts.map((_, i) => i).slice(1);
    drafts.splice(pool[Math.floor(pool.length / 2)], 1);
  }

  // Chapter chips need distinct names.
  const seen = new Map<string, number>();
  for (const draft of drafts) {
    const count = (seen.get(draft.label) ?? 0) + 1;
    seen.set(draft.label, count);
    if (count > 1) draft.label = `${draft.label} (${count})`;
  }

  const intro: Draft = {
    template: "intro",
    label: "In this video",
    eyebrow: "In this video",
    title: videoTitle,
    items: drafts.slice(0, 5).map((d) => ({ title: d.label })),
  };
  const all: Draft[] = [intro, ...drafts];
  if (exerciseTitle) {
    all.push({
      template: "yourTurn",
      label: "Your turn",
      eyebrow: "Your turn",
      title: exerciseTitle,
      body: "When the video ends, this is waiting for you in the next steps. You can also explore what came up with Reflections.",
      reflectPrompt: "I would like to reflect on what came up for me in this video.",
    });
  }

  // Estimated times: the introduction first, then an even spread.
  const start = Math.min(12, duration * 0.06);
  const end = duration * (exerciseTitle ? 0.93 : 0.97);
  const middle = all.length - 1;
  return all.map((draft, index) => ({
    ...draft,
    id: `s${index}`,
    approx: index === 0 ? 0 : start + ((end - start) * (index - 1)) / Math.max(1, middle - (exerciseTitle ? 1 : 0)),
  })).map((scene, index, list) =>
    // The closing "your turn" sits right at the end.
    index === list.length - 1 && scene.template === "yourTurn" ? { ...scene, approx: end } : scene
  );
}

/* The scenes for one video block of a lesson, or null when the lesson has
   nothing written to draw from. */
export function scenesForVideo(
  blocks: LessonBlock[],
  video: Extract<LessonBlock, { kind: "video" }>,
  fallbackTitle: string
): VisualScene[] | null {
  if (!video.playbackId) return null;
  const handMade = HAND_MADE[video.playbackId];
  if (handMade) return handMade;
  const index = blocks.indexOf(video);
  const scenes = generateScenes(
    blocks,
    index < 0 ? blocks.findIndex((b) => b.kind === "video" && b.playbackId === video.playbackId) : index,
    video.title ?? fallbackTitle,
    video.durationSeconds || 300
  );
  return scenes.length >= 2 ? scenes : null;
}

/* ── Timing ───────────────────────────────────────────────────────────── */

export interface TranscriptCue {
  start: number;
  text: string;
}

const STOP = new Set(
  "a an and are as at be but by can do for from has have how i if in into is it its may more not of on or our so than that the their them then there these they this to us was we what when where which who why will with you your about after all also am been before being both each just like me my no one out over own same some such too up very".split(" ")
);

/* Lower-case word stems (first six letters), without common words. */
function stems(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[‘’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => w.slice(0, 6));
}

function sceneKeywords(scene: VisualScene): Set<string> {
  const parts = [scene.cue ?? "", scene.title, scene.label];
  if (scene.template !== "ladder" && scene.template !== "intro") {
    for (const item of scene.items ?? []) parts.push(item.title);
  }
  return new Set(stems(parts.join(" ")));
}

/* Work out each scene's start time. Scenes keep their written order. Each
   scene is scored against every moment of the transcript (rarer words count
   for more, and moments near the estimate are preferred); the best in-order
   set of matches wins, and unmatched scenes are spaced between neighbours. */
export function resolveSceneTimes(
  scenes: VisualScene[],
  cues: TranscriptCue[] | null,
  duration: number
): number[] {
  const n = scenes.length;
  const total = Math.max(duration, scenes[n - 1]?.approx ?? 0, 1);
  const matched: (number | null)[] = scenes.map(() => null);
  matched[0] = 0;

  if (cues && cues.length > 3) {
    const cueStems = cues.map((cue) => new Set(stems(cue.text)));
    const frequency = new Map<string, number>();
    for (const set of cueStems) for (const s of set) frequency.set(s, (frequency.get(s) ?? 0) + 1);
    const m = cues.length;

    // score[i][j]: how well scene i fits the two cues starting at j.
    const score: number[][] = scenes.map((scene, i) => {
      if (i === 0 || scene.template === "yourTurn") return new Array<number>(m).fill(0);
      const keys = sceneKeywords(scene);
      return cues.map((cue, j) => {
        let s = 0;
        for (const key of keys) {
          if (cueStems[j].has(key) || cueStems[j + 1]?.has(key)) {
            s += 1 / (1 + (frequency.get(key) ?? 0) / 2);
          }
        }
        if (s < 0.2) return 0;
        const drift = Math.abs(cue.start - scene.approx) / total;
        return s * (1 - Math.min(0.6, drift));
      });
    });

    // Best in-order assignment. best[i][j] = best total using scenes 0..i
    // with the last matched cue at or before j; a scene may stay unmatched.
    const best: number[][] = [];
    const pick: (number | null)[][] = [];
    for (let i = 0; i < n; i++) {
      best.push(new Array<number>(m).fill(0));
      pick.push(new Array<number | null>(m).fill(null));
      for (let j = 0; j < m; j++) {
        // Option A: scene i not matched at j — carry from the left / above.
        let value = i > 0 ? best[i - 1][j] : 0;
        let chosen: number | null = null;
        if (j > 0 && best[i][j - 1] > value) {
          value = best[i][j - 1];
          chosen = pick[i][j - 1];
        }
        // Option B: scene i matched exactly at j.
        if (score[i][j] > 0) {
          const before = i > 0 && j > 0 ? best[i - 1][j - 1] : 0;
          if (before + score[i][j] > value) {
            value = before + score[i][j];
            chosen = j;
          }
        }
        best[i][j] = value;
        pick[i][j] = chosen;
      }
    }
    let j = m - 1;
    for (let i = n - 1; i >= 1 && j >= 0; i--) {
      const chosen = pick[i][j];
      if (chosen !== null && best[i][j] > (i > 0 ? best[i - 1][j] : 0)) {
        matched[i] = cues[chosen].start;
        j = chosen - 1;
      }
    }
  }

  // Fill the gaps between matched scenes, following the estimates' spacing.
  const times: number[] = [];
  for (let i = 0; i < n; i++) {
    if (matched[i] !== null) {
      times.push(matched[i] as number);
      continue;
    }
    let a = i - 1;
    while (a > 0 && matched[a] === null) a--;
    let b = i + 1;
    while (b < n && matched[b] === null) b++;
    const ta = matched[a] ?? 0;
    const tb = b < n ? (matched[b] as number) : Math.max(total * 0.97, ta + (n - a) * 4);
    const pa = scenes[a].approx;
    const pb = b < n ? scenes[b].approx : total;
    const fraction = pb > pa ? (scenes[i].approx - pa) / (pb - pa) : (i - a) / (b - a);
    times.push(ta + (tb - ta) * Math.min(0.98, Math.max(0.02, fraction)));
  }
  // Keep strictly in order with a little room between scenes.
  for (let i = 1; i < n; i++) times[i] = Math.max(times[i], times[i - 1] + 3);
  return times;
}
