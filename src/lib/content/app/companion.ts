/* Words for the iOS app's conversation cards and calm-down tool.

   Every line here is Laura and Esther's own wording from the course
   lessons, named by the lesson it comes from. Where a lesson asks a
   question of one person ("my partner"), the card speaks it to the person
   across the table ("you") so it can be read aloud. Edit freely: the app
   fetches this from the website (/api/app/companion), so a change here
   reaches every phone without a new app build.

   A card's lesson decides its module, so a member only sees cards from
   modules they can open. */

export interface CardSource {
  lessonId: string;
  prompts: string[];
}

/** Modules whose cards never appear in the home-screen widget. */
export const PRIVATE_MODULE_NUMBERS = [5];

export const CARD_INTRO =
  "Questions from your lessons, to talk through together. One of you reads a card aloud, and you both answer.";

export const CARD_HOW_TO = [
  "Take turns to speak and to listen.",
  "You may remember the same event differently. Notice any urge to correct, and try: “That is so interesting. Tell me more.”",
  "You always have a choice about what you share. Skip any card.",
  "If a conversation becomes heated, stop and take some time to regulate.",
];

export const CARD_SOURCES: CardSource[] = [
  // Before You Begin
  {
    lessonId: "our-ground-rules",
    prompts: [
      "When we are doing this programme, something that would help me feel listened to is…",
      "If I become upset or overwhelmed, what I would like from you is…",
      "Something I do not find helpful when I am struggling is…",
      "What words could either of us use to say, “I need to stop for now”?",
      "Something I hope to understand better about our relationship is…",
    ],
  },

  // Module 1: Your Relationship Journey
  {
    lessonId: "in-the-beginning",
    prompts: [
      "What can I remember about how we first met?",
      "What were my earliest impressions of you?",
      "When did I begin to think this relationship might become important to me?",
    ],
  },
  {
    lessonId: "building-our-relationship",
    prompts: [
      "What are some of my happiest memories from our relationship?",
      "What experiences brought us closer together?",
      "What moments helped build trust between us?",
      "What strengths have helped us build our relationship?",
    ],
  },
  {
    lessonId: "looking-at-us-today",
    prompts: [
      "What do I admire most about you today?",
      "What am I most grateful for in our relationship?",
      "What do I hope we never lose in our relationship?",
      "What would we like to take into the next chapter of our relationship?",
    ],
  },
  {
    lessonId: "relationship-check-in",
    prompts: ["How am I? How do I think you are? How do I think we are?", "Is there anything either of us needs right now?"],
  },

  // Module 2: Understanding Your Nervous System
  {
    lessonId: "hierarchy-neuroception-co-regulation",
    prompts: ["Where am I on my nervous system ladder right now?"],
  },
  {
    lessonId: "regulation-and-reconnection-plan",
    prompts: [
      "When you notice I am becoming activated, it may help if you…",
      "When you notice I am shutting down, it may help if you…",
      "What activities help us co-regulate or bring us back to connection?",
    ],
  },

  // Module 3: Attachment
  {
    lessonId: "attachment-part-6",
    prompts: [
      "When do I feel safest and most connected to you?",
      "What helps me feel reassured without making you responsible for all of my feelings?",
      "How can I ask for space without making you feel abandoned?",
      "What helps us reconnect after conflict?",
      "What is one thing each of us can do this week that could help our relationship feel a little more secure?",
    ],
  },
  {
    lessonId: "attachment-part-8",
    prompts: ["What is one small thing we would both like to practise moving forward?"],
  },

  // Module 4: Communication
  {
    lessonId: "communication-part-1",
    prompts: [
      "What deposits have we each made into our relationship over the last 24 hours?",
      "What helped me feel connected or cared for?",
      "What is one small deposit we could each make today?",
    ],
  },
  {
    lessonId: "communication-part-2",
    prompts: ["One thing I appreciate about you is…", "I appreciate when you… because it helps me feel…"],
  },
  {
    lessonId: "communication-part-3",
    prompts: [
      "Can we give our pattern a name that makes sense to both of us?",
      "What could help us recognise the pattern earlier?",
    ],
  },
  {
    lessonId: "communication-part-6",
    prompts: ["Which repair phrase would we both feel comfortable using next time?"],
  },

  // Module 5: Sex and Intimacy (never shown in the widget)
  {
    lessonId: "intimacy-part-4",
    prompts: ["Something I would like you to understand about how desire works for me is…"],
  },
  {
    lessonId: "intimacy-part-6",
    prompts: [
      "What helps me experience intimacy as a choice rather than an obligation?",
      "We want intimacy in our relationship to feel…",
      "One small thing we would both like to try is…",
    ],
  },

  // Module 6: Boundaries, Privacy and Secrecy
  {
    lessonId: "boundaries-part-1",
    prompts: [
      "How comfortable do I feel expressing my needs and boundaries to you?",
      "Is there a boundary I would like you to understand better?",
    ],
  },
  {
    lessonId: "boundaries-part-3",
    prompts: [
      "How can we create a relationship where we both feel free to be ourselves, safe enough to be honest and secure enough to trust each other?",
    ],
  },

  // Module 7: Bringing It All Together
  {
    lessonId: "final-part-1",
    prompts: [
      "When disagreements, misunderstandings or times of disconnection come, which tools from the programme would I most like us to reach for?",
      "How will we keep talking, keep listening, keep being curious about each other and keep making time for our relationship?",
    ],
  },
];

/* The calm-down tool, from Before You Begin and Module 2. */
export const CALM = {
  pause: {
    title: "If a Conversation Becomes Heated",
    body:
      "If you become overwhelmed, or a conversation becomes heated and you are unable to engage constructively, stop rather than pushing through it. Take some time to regulate, and return when you both feel able.",
    lessonId: "welcome-to-the-programme",
  },
  ladder: {
    question: "Where am I on my nervous system ladder right now?",
    lessonId: "hierarchy-neuroception-co-regulation",
    states: [
      {
        id: "ventral" as const,
        title: "Settled and connected",
        body: "Feeling more settled, safe and connected.",
        helps: [
          "A calm voice, a warm facial expression, reassuring touch, someone listening without judgement, or simply knowing someone is there with us can help our nervous system settle.",
        ],
      },
      {
        id: "sympathetic" as const,
        title: "Fight or flight",
        body: "Activated and ready to fight or flee. Your body has mobilised energy.",
        helps: [
          "Movement or a walk",
          "Music or fresh air",
          "Time away from a difficult conversation",
          "Slow your breathing, with a longer exhale",
        ],
      },
      {
        id: "dorsal" as const,
        title: "Shut down",
        body: "Frozen, overwhelmed, shut down or disconnected. Becoming calmer may not be what you need.",
        helps: [
          "Gentle movement or fresh air",
          "A shower, something to eat or drink",
          "Connecting with someone",
        ],
      },
    ],
  },
  breathing: {
    title: "Slow Your Breathing",
    lessonId: "hierarchy-neuroception-co-regulation",
    steps: [
      "Breathe in gently for 6 seconds, and out slowly for 8.",
      "Repeat for about 10 breaths.",
      "Do not worry about breathing perfectly. Simply notice the rhythm of your own breath.",
    ],
    inSeconds: 6,
    outSeconds: 8,
    breaths: 10,
    gentler: "If that count feels uncomfortable, shorten it: slow and comfortable matters more than the numbers.",
  },
  notice: {
    title: "Notice What Is Happening",
    intro: "Your nervous system is constantly looking for cues of safety and threat. Gently notice:",
    lessonId: "hierarchy-neuroception-co-regulation",
    items: [
      { title: "Inside", body: "What is happening within your body. Perhaps you are tired, in pain, hungry or already stressed." },
      { title: "Outside", body: "What is happening around you. Somewhere noisy or unfamiliar, or too many demands competing for your attention." },
      { title: "Between", body: "What you pick up from another person. Tone of voice, facial expression, silence, body language." },
    ],
  },
  returning: {
    title: "Coming Back Together",
    body:
      "A pause works best when there is an intention to return. When you both feel ready, agree when you will come back to the conversation, and what each of you might need before you do.",
    lessonId: "our-ground-rules",
  },
  support:
    "If something significant comes up that feels too difficult to manage on your own, consider seeking support from a qualified professional.",
};

/** The worksheet the calm-down tool shows as "Your Plan". */
export const PLAN_SOURCE = { lessonId: "regulation-and-reconnection-plan", exerciseId: "m2-regulation-reconnection-plan" };
