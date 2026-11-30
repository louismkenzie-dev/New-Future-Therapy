/* Visual lessons: animated, on-brand graphics that play beside a lesson
   video, in step with what Laura and Esther are saying.

   Each set of visuals belongs to ONE recording (keyed by its Mux playback
   id), so if a video is ever replaced its visuals quietly switch off until
   they are re-made for the new recording — members never see graphics out
   of step with the speech.

   Timing: every scene names the words that are spoken when it should
   appear (`cue`). On the server those words are looked up in the video's
   auto-generated transcript; until that has happened (or if the words are
   not found) the scene falls back to `approx`, an estimate in seconds.

   Content here is drawn only from the approved written lesson and must not
   add ideas that are not in the video or the lesson. */

export type VisualTemplate =
  | "keyIdea"
  | "trio"
  | "ladder"
  | "contrast"
  | "breath"
  | "yourTurn";

export interface VisualItem {
  /** courseIcon name (lucide). */
  icon?: string;
  title: string;
  body?: string;
}

export interface VisualScene {
  id: string;
  template: VisualTemplate;
  /** Words spoken in the video when this scene should appear. */
  cue?: string;
  /** Fallback start time in seconds when the cue cannot be matched. */
  approx: number;
  /** Short label for the chapter dots and for Reflections context. */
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

export interface LessonVisuals {
  lessonId: string;
  scenes: VisualScene[];
}

const LADDER_RUNGS: VisualItem[] = [
  { icon: "sun", title: "Ventral", body: "Connection, curiosity and flexible thinking" },
  { icon: "zap", title: "Sympathetic", body: "Energy mobilised to protect you" },
  { icon: "battery-low", title: "Dorsal", body: "Shutdown or disconnection" },
];

/* Module 2, Part 2 — The Ladder, Neuroception and Co-Regulation. */
const MODULE2_PART2: LessonVisuals = {
  lessonId: "hierarchy-neuroception-co-regulation",
  scenes: [
    {
      id: "three-ideas",
      template: "trio",
      approx: 0,
      label: "Three ideas",
      eyebrow: "Going a little deeper",
      title: "Three ideas from Polyvagal Theory",
      body: "You do not need to remember the terms. What matters is what they tell you about yourself, your partner and your relationship.",
      items: [
        { icon: "arrow-up-down", title: "Hierarchy" },
        { icon: "eye", title: "Neuroception" },
        { icon: "hand-heart", title: "Co-regulation" },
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
      cue: "right now",
      approx: 135,
      label: "Where am I?",
      eyebrow: "A question to carry with you",
      title: "Where am I on my ladder right now?",
      body: "We move up and down many times a day. The goal is not to stay at the top, but to find our way back towards connection.",
    },
    {
      id: "neuroception",
      template: "trio",
      cue: "neuroception",
      approx: 165,
      label: "Neuroception",
      eyebrow: "Neuroception",
      title: "Your body is always reading cues",
      body: "Cues of safety and threat, often outside your awareness, come from three places.",
      items: [
        { icon: "heart", title: "Inside", body: "Tired, in pain, hungry or already stressed" },
        { icon: "house", title: "Outside", body: "Noise, somewhere unfamiliar, too many demands" },
        { icon: "users", title: "Between", body: "Tone of voice, facial expression, silence" },
      ],
    },
    {
      id: "i-am-fine",
      template: "contrast",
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
      cue: "co-regulation",
      approx: 235,
      label: "Co-regulation",
      eyebrow: "Co-regulation",
      title: "We do not regulate entirely on our own",
      body: "A calm voice, a warm expression, someone listening without judgement: our nervous systems help each other settle.",
    },
    {
      id: "support-not-responsibility",
      template: "contrast",
      cue: "responsib",
      approx: 275,
      label: "Support",
      eyebrow: "An important difference",
      title: "Support, not responsibility",
      items: [
        { icon: "hand-heart", title: "Support", body: "Allowing your partner to help you settle" },
        { icon: "anchor", title: "Not responsibility", body: "Expecting your partner to regulate you for you" },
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
  ],
};

/* Keyed by the exact recording the scenes were timed against. */
const BY_PLAYBACK_ID: Record<string, LessonVisuals> = {
  HKsmxL00OgX8Bnj9CjsWv2ip02yaVuPYfWCvsRizqoMRg: MODULE2_PART2,
};

export function visualsForVideo(playbackId: string): LessonVisuals | null {
  return (playbackId && BY_PLAYBACK_ID[playbackId]) || null;
}

/* Normalise text for cue matching: lower case, letters and digits only. */
function norm(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export interface TranscriptCue {
  start: number;
  text: string;
}

/* Work out each scene's start time. Scenes stay in their written order: a
   cue is only searched for after the previous scene's time, so a word said
   early on (say "ladder" in the introduction) cannot pull a later scene
   forward. Unmatched scenes use their estimate, nudged to keep order. */
export function resolveSceneTimes(
  scenes: VisualScene[],
  cues: TranscriptCue[] | null
): number[] {
  // One running transcript, with the start time of each character's cue.
  let text = "";
  const starts: number[] = [];
  for (const cue of cues ?? []) {
    const piece = norm(cue.text);
    if (!piece) continue;
    const chunk = (text ? " " : "") + piece;
    text += chunk;
    for (let i = 0; i < chunk.length; i++) starts.push(cue.start);
  }

  const times: number[] = [];
  let prev = 0;
  let searchFrom = 0;
  scenes.forEach((scene, index) => {
    let time = index === 0 ? 0 : Math.max(scene.approx, prev + 1);
    if (index > 0 && scene.cue && text) {
      const at = text.indexOf(norm(scene.cue), searchFrom);
      if (at >= 0) {
        time = Math.max(starts[at], prev + 1);
        searchFrom = at + 1;
      }
    }
    times.push(time);
    prev = time;
  });
  return times;
}
