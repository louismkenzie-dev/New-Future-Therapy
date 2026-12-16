/* Words for the /couples-relationship-programme page.

   Most of this is word for word from Laura and Esther's "Benefits and Key
   Learning" document (16 Dec 2026): who the programme is designed for, the
   additional tools, and what they hope you will take away. Each module's
   own overview is in courses/growing-together/overviews.ts. Keep
   "programme" (never "course") in anything a customer reads. */

/* "Who Is the Programme Designed For?" */
export const DESIGNED_FOR = {
  lede:
    "The NewFuture Therapy Couples Relationship Programme is designed for adults aged 18 and over, whether single, partnered, monogamous, non-monogamous, polyamorous, LGBTQIA+ or questioning.",
  cards: [
    {
      title: "On Your Own or Together",
      body: "You can complete the programme individually or alongside a partner, exploring your own experiences before deciding what you feel comfortable sharing.",
    },
    {
      title: "Whatever Is Happening for You",
      body: "You do not need to be experiencing relationship difficulties to benefit. The programme is equally relevant to those who want to better understand themselves, strengthen an existing relationship or develop healthier ways of relating in future relationships.",
    },
    {
      title: "On Its Own or Alongside Counselling",
      body: "The programme can also be used as a standalone educational resource or alongside individual or couples counselling.",
    },
  ],
  safety:
    "It is a self-led psychoeducational programme and is not a replacement for counselling, medical advice, professional assessment or crisis support. It is not suitable for working through relationship difficulties together where there is domestic abuse, coercive control, intimidation or where either person feels unsafe.",
};

/* "Additional Tools to Support Your Relationship Journey". The icon names
   are lucide icons, chosen in the page. */
export const PROGRAMME_TOOLS_INTRO =
  "Throughout the programme, you will have opportunities to revisit your learning, reflect on your experiences and continue developing your understanding of yourself and your relationships.";

export const PROGRAMME_TOOLS: { id: string; title: string; body: string[]; list?: string[] }[] = [
  {
    id: "questions-for-you",
    title: "Questions For You",
    body: [
      "Guided individual reflections designed to help you explore your thoughts, feelings, experiences, needs and relationship patterns.",
      "Your reflections are private from your partner unless you choose to share them. There is no expectation to share everything you have written.",
    ],
  },
  {
    id: "questions-together",
    title: "Questions Together",
    body: [
      "Guided conversations designed to help you explore your different experiences, needs and perspectives with curiosity and respect.",
      "The purpose is not necessarily to agree, but to develop a greater understanding of each other.",
    ],
  },
  {
    id: "moment-to-notice",
    title: "A Moment to Notice",
    body: [
      "Short, interactive opportunities to notice your thoughts, feelings, behaviours and responses without judgement.",
    ],
  },
  {
    id: "journal",
    title: "Your Personal Journal",
    body: [
      "A dedicated space to explore your experiences, capture your learning and reflect on what feels meaningful to you throughout your relationship journey.",
    ],
  },
  {
    id: "check-in",
    title: "Your Relationship Check-In",
    body: [
      "A guided opportunity to regularly check in with yourself and your partner using three simple questions:",
    ],
    list: ["How Am I?", "How Do I Think You Are?", "How Do I Think We Are?"],
  },
  {
    id: "ai-reflections",
    title: "AI-Supported Reflections",
    body: [
      "Optional AI-supported reflection opportunities designed to encourage further curiosity, self-awareness and personal exploration.",
      "These are educational tools, not counselling, professional assessments or emergency support.",
    ],
  },
  {
    id: "learning-path",
    title: "Your Learning Path",
    body: [
      "Work through the programme at your own pace, revisit topics that feel particularly relevant to you and continue your learning when you feel ready.",
    ],
  },
];

/* The check-in's own closing line, shown under its three questions. */
export const CHECK_IN_NOTE =
  "The purpose is not to get it right, but to become curious about how you and your partner are actually experiencing things.";

/* "What We Hope You Will Take Away" */
export const TAKEAWAYS = {
  intro:
    "Our programme is not about creating the perfect relationship, changing your partner or teaching you how to agree on everything.",
  lead: "It is about helping you develop:",
  points: [
    "Greater self-awareness.",
    "A deeper understanding of your partner.",
    "Greater awareness of what happens between you.",
    "More curiosity and less judgement.",
    "Healthier ways of communicating.",
    "Greater understanding of your emotional and intimate needs.",
    "Respect for individuality, boundaries and personal choice.",
    "Practical ways to navigate difficulties and reconnect.",
    "Greater awareness of what supports trust and emotional connection.",
    "The confidence to make informed choices about your relationships.",
  ],
  closing:
    "Because when we begin to understand ourselves, our partner and the patterns that develop between us, we create opportunities to respond differently.",
  signature: "Laura & Esther, NewFuture Therapy",
};

/* Shown beside the photographs in "Your Guides". */
export const WHY_LAURA_AND_ESTHER: string[] = [
  "Counsellors and couples therapists, registered with BACP.",
  "The programme is built on the same foundations as their work with couples in Wakefield & Online.",
  "Every video, reflection and exercise was written and recorded by them.",
];

export const PROGRAMME_FAQS: { question: string; answer: string }[] = [
  {
    question: "Do we need to be having difficulties to benefit?",
    answer:
      "No. You do not need to be experiencing relationship difficulties to benefit. The programme is equally relevant to those who want to better understand themselves, strengthen an existing relationship or develop healthier ways of relating in future relationships.",
  },
  {
    question: "Can I take the programme on my own?",
    answer:
      "Yes. You can complete the programme individually or alongside a partner, exploring your own experiences before deciding what you feel comfortable sharing. It is designed for adults aged 18 and over, whether single, partnered, monogamous, non-monogamous, polyamorous, LGBTQIA+ or questioning.",
  },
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
      "No. It is a self-led psychoeducational programme and is not a replacement for counselling, medical advice, professional assessment or crisis support. It can be used as a standalone educational resource or alongside individual or couples counselling, and one-to-one or couples therapy with us is always available, starting with a free 15-minute initial consultation.",
  },
  {
    question: "Is the programme right for every relationship?",
    answer:
      "It is not suitable for working through relationship difficulties together where there is domestic abuse, coercive control, intimidation or where either person feels unsafe. If that is part of your experience, please reach out to us or to a specialist service for support.",
  },
  {
    question: "What are the AI-supported reflections?",
    answer:
      "Optional AI-supported reflection opportunities designed to encourage further curiosity, self-awareness and personal exploration. These are educational tools, not counselling, professional assessments or emergency support, and you never have to use them.",
  },
  {
    question: "How long does it take?",
    answer:
      "Each module shows roughly how long its videos, reading and reflections take. Work through the programme at your own pace, revisit topics that feel particularly relevant to you and continue your learning when you feel ready. Your progress is saved as you go.",
  },
  {
    question: "Who can see what I write?",
    answer:
      "You, and only you, unless you choose to share a specific reflection with a linked partner. There is no expectation to share everything you have written. Your written reflections are encrypted and never visible to other members.",
  },
];
