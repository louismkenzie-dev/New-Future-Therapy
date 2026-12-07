/* Our Journey: the members' own journal. Prompts to write to, grouped by
   what the entry is about. Shared by the website (/learn/journey) and the
   app (/api/app/journey), so the two always offer the same words.

   Copy rules: British English, no contractions, never gendered, every
   relationship structure and every stage of adult life equally. */

export type JourneyTopic = "each_other" | "yourself" | "the_course" | "free";

export interface JourneyTopicPrompts {
  id: Exclude<JourneyTopic, "free">;
  label: string;
  detail: string;
  prompts: string[];
}

export const JOURNEY_TOPICS: JourneyTopicPrompts[] = [
  {
    id: "each_other",
    label: "Each Other",
    detail: "How you are feeling about your partner and your relationship.",
    prompts: [
      "A moment recently when I felt close to my partner, and what made it feel that way.",
      "Something I would like my partner to understand about me.",
      "What I would like more of in our relationship.",
      "Something my partner did lately that I appreciated, and whether I told them.",
      "A conversation that did not go the way I hoped, and what I wish had happened.",
    ],
  },
  {
    id: "yourself",
    label: "Yourself",
    detail: "What you are noticing in yourself: feelings, needs and patterns.",
    prompts: [
      "How I am really feeling today, and where I notice it in my body.",
      "What I notice about how I respond when we disagree.",
      "Something I need at the moment that I find hard to ask for.",
      "A pattern I keep noticing in myself, and when it tends to show up.",
      "Something I am proud of in how I have handled things lately.",
    ],
  },
  {
    id: "the_course",
    label: "The Course",
    detail: "What the programme is bringing up for you.",
    prompts: [
      "What has stayed with me from the programme this week?",
      "An idea from a lesson that changed how I see something.",
      "Something from the course I would like to try in everyday life.",
      "A part of the course that felt difficult, and why it might have felt that way.",
      "What I would like to talk about with my partner after this module.",
    ],
  },
];

export const JOURNEY_TOPIC_LABELS: Record<JourneyTopic, string> = {
  each_other: "Each Other",
  yourself: "Yourself",
  the_course: "The Course",
  free: "In My Own Words",
};

export const JOURNEY_MAX_CHARS = 10_000;

export function isJourneyTopic(value: unknown): value is JourneyTopic {
  return value === "each_other" || value === "yourself" || value === "the_course" || value === "free";
}
