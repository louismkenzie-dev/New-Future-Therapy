/* Words for the /couples-relationship-programme page.

   DRAFT, WAITING FOR ESTHER. Louis asked Esther for bullet points answering
   four questions: who is this for, what does it help people understand or
   practise, why choose it instead of (or while waiting for) sessions, and
   why are Esther and Laura qualified to teach it. Until they arrive, the
   answers below are drawn only from what the site already says. Replace
   each list with Esther's bullets as they are, and keep "programme" (never
   "course") in anything a customer reads. */

export interface PageAnswer {
  heading: string;
  points: string[];
}

export const PROGRAMME_ANSWERS: PageAnswer[] = [
  {
    heading: "Who It Is For",
    points: [
      "Couples who want to understand each other better, whether things feel steady or strained.",
      "Adults of every age, from early adulthood to later life.",
      "Every kind of relationship: LGBTQIA+ and heterosexual, monogamous, non-monogamous and polyamorous.",
      "Anyone who would rather start on their own first, with a partner joining later if and when it feels right.",
    ],
  },
  {
    heading: "What You Will Understand and Practise",
    points: [
      "The story of your relationship so far, and the patterns that have shaped it.",
      "How your nervous system responds under stress, and how to settle together.",
      "Attachment, and why closeness and distance can feel the way they do.",
      "Communicating, repairing after conflict, intimacy, and healthy boundaries.",
    ],
  },
  {
    heading: "Instead of Sessions, or While You Wait",
    points: [
      "Work at your own pace, at home, at times that suit you both.",
      "A structured place to begin while you wait for counselling to start.",
      "Something to return to between sessions, or after therapy has ended.",
      "It is not a replacement for therapy, and we say clearly when more support would help.",
    ],
  },
  {
    heading: "Why Laura and Esther",
    points: [
      "Counsellors and couples therapists, registered with BACP.",
      "The programme is built on the same foundations as their work with couples in Wakefield & Online.",
      "Every video, reflection and exercise was written and recorded by them.",
    ],
  },
];

export const PROGRAMME_FAQS: { question: string; answer: string }[] = [
  {
    question: "What is a tailored path?",
    answer:
      "A small group of modules chosen for what brings you here. You answer three short questions, we suggest the modules that fit and explain why, and you can take them together for less than buying each one separately. You can always choose the full programme instead, or add more modules later.",
  },
  {
    question: "Can I buy one module rather than the whole programme?",
    answer:
      "Yes. You can buy the full programme, or start with the module that feels most relevant to you. Every purchase includes the Introduction, and you can add other modules later.",
  },
  {
    question: "Does one purchase cover both of us?",
    answer:
      "Yes. Whoever buys invites their partner with a private link. You each have your own account, your own progress and your own private reflections, and you choose what, if anything, to share with each other.",
  },
  {
    question: "Is this the same as therapy?",
    answer:
      "No, and we are careful about the difference. The programme is a guided space for learning and reflection, built on the same foundations as our practice, but it is not a substitute for therapy. If something needs more than a programme can offer, one-to-one or couples therapy with us is always available, starting with a free 15-minute initial consultation.",
  },
  {
    question: "How long does it take?",
    answer:
      "Each module shows roughly how long its videos, reading and reflections take. There is no schedule and no pressure, and your progress is saved as you go.",
  },
  {
    question: "Who can see what I write?",
    answer:
      "You, and only you, unless you choose to share a specific reflection with a linked partner. Your written reflections are encrypted and never visible to other members.",
  },
];
