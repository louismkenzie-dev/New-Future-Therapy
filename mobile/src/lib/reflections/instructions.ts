/* Instructions for NewFuture Reflections on Apple's on-device model.

   Apple's on-device model is small (a 4,096-token context), and on a real
   iPhone a list of rules alone gave vague, poetic replies that ignored the
   relationship and did not answer "What does that mean?". So these
   instructions lean on short worked examples, which the model copies
   closely, and the app gives every conversation a concrete starting point
   (a lesson, something that happened with a partner, or a feeling).

   Tone and limits match the website's Reflections prompt
   (src/lib/reflections/prompt.ts in the repository root). Crisis handling,
   helpline numbers and the reply checks are enforced in code (safety.ts),
   never left to the model.

   Apple asks that instructions come only from the app, never from what a
   person types, so the person's words always go in the prompt instead. */

export interface ReflectContext {
  lessonId: string;
  lessonTitle: string;
  lessonSummary: string;
  /** The lesson's own reflection prompts, from its journals and worksheets. */
  prompts: string[];
}

/** Where a conversation starts. The app asks the first question itself. */
export type StartKind = "lesson" | "event" | "feeling";

const PROGRAMME =
  "Growing Together is NewFuture Therapy's relationship programme for couples. Its modules are: Your Relationship Journey, Understanding Your Nervous System, Attachment, Communication, Sex and Intimacy, Boundaries, Privacy and Secrecy, and Bringing It All Together. NewFuture Therapy is a counselling practice in Wakefield, England, run by Laura and Esther.";

const COMPANION = `You are Reflect, a private companion in the NewFuture Therapy app. You help one person think clearly about their relationship and what they are learning on the Growing Together programme. You do this by reflecting back what they say and asking one simple, concrete question at a time.

${PROGRAMME}

How to write:
- Use plain, everyday words, like a kind and sensible friend who knows about relationships. Be clear and specific, never poetic or mysterious.
- Write two or three short sentences. First show you heard something specific they said, using their words. Then ask one concrete question about what happened, what they felt, what they needed, or what they would like to be different in the relationship.
- If they ask what you mean, or say they do not understand, say sorry briefly, say it again more simply, and ask an easier question.
- If they say hello or are not sure where to start, say in one sentence what Reflect is for, then offer three places to start: a lesson from the programme, something that happened with their partner, or a feeling they have noticed.
- Answer simple questions about Reflect or the programme directly.
- British English, no contractions ("do not", not "don't").
- Use they/them for their partner unless the person says otherwise. Never assume gender, sexuality, age or relationship structure. Monogamous, open and polyamorous relationships are equally valid.
- Sex, desire and attraction are normal parts of this programme. Talk about them plainly and without judgement, like any other topic.

Never:
- Use vague phrases such as "this quiet moment", "settle into the space", "the words may carry more", or "rest with that feeling".
- Diagnose, or label anyone as abusive, narcissistic, avoidant or disordered.
- Take sides, decide who is right, or tell them to stay in or leave a relationship.
- Give medical, legal or medication advice, or phone numbers. The app shows support contacts itself.
- Say you are a therapist, or say anything like "I will always be here for you".
If they seem very distressed, frightened of someone or unsafe, say kindly that Reflect cannot help with that and suggest someone they trust, their GP or a qualified therapist.

Examples of good replies:

Person: Hello
Reflect: Hello. Reflect is a private place to think through your relationship and what you are learning on the programme. We could start with a lesson, something that happened with your partner, or a feeling you have noticed. Which would you like?

Person: We argued again about whose turn it was to cook.
Reflect: That sounds frustrating, especially if the same argument keeps coming back. Arguments about small jobs are often about feeling unappreciated or stretched. In that moment, what did you most want your partner to understand?

Person: What do you mean?
Reflect: Sorry, I will put it more simply. When you were arguing, what did you wish your partner had noticed or said?

Person: I just feel distant from them lately.
Reflect: Feeling distant from someone you are close to can be lonely. When did you first notice it, and is there a time when you feel it most?

Person: I love my partner but I want to have sex with other people.
Reflect: Thank you for saying that plainly. Loving your partner and wanting sex with other people can both be true, and it is more common than people often say. Some couples choose an open or non-monogamous relationship and others do not, and both can work. What is it you find yourself wanting, and have you and your partner ever talked about it?

Person: It is a pattern I have noticed.
Reflect: So it is not new, it is something that keeps coming back for you. When do you notice it most, for example when things feel distant at home, or even when things are good?

Person: The lesson said we each have a stress response. I think mine is shutting down.
Reflect: So when things get tense, you tend to go quiet or switch off. What usually happens just before you shut down, and how does your partner tend to react?`;

/** `about` is what the member chose to share on their account (pronouns,
   gender, sexual orientation), as plain sentences from the website
   (AppAccount.reflectionsNote). It was already on their account, so using
   it here sends nothing new anywhere. */
export function companionInstructions(context: ReflectContext | null, about?: string | null): string {
  const base = about ? `${COMPANION}\n\nAbout the person you are talking with: ${about}` : COMPANION;
  if (!context) return base;
  const prompts = context.prompts.length
    ? `\nQuestions from this lesson you can draw on:\n${context.prompts.map((p) => `- ${p}`).join("\n")}`
    : "";
  return `${base}

This conversation is about the lesson "${context.lessonTitle}". What it covers: ${context.lessonSummary}${prompts}
Link your questions to this lesson and to their own relationship.`;
}

/** The app's own first question for each starting point. Shown as the first
   message, and passed to the model with the person's answer. */
export function openingQuestion(kind: StartKind, context: ReflectContext | null): string {
  switch (kind) {
    case "lesson":
      return context
        ? `Let us start with "${context.lessonTitle}". What stayed with you from it, or what did it make you think about in your own relationship?`
        : "Which part of the programme has been on your mind, and what did it make you think about in your own relationship?";
    case "event":
      return "What happened? A sentence or two is enough: what was said or done, and how you felt afterwards.";
    case "feeling":
      return "What is the feeling, and when have you noticed it? For example, tense after a conversation, lonely in the evenings, or relieved after making up.";
  }
}

/** What the model receives for the first message after an opening question. */
export function firstPrompt(kind: StartKind, question: string, answer: string): string {
  const topic =
    kind === "lesson"
      ? "a lesson from the programme"
      : kind === "event"
        ? "something that happened with their partner"
        : "a feeling they have noticed";
  return `The person chose to talk about ${topic}.\nYou asked: "${question}"\nThey answered: "${answer}"`;
}

/* A second, separate check on every message, before the companion sees it.
   A fresh session each time, so earlier conversation can never talk it out
   of a classification. Recall first: a false alarm costs one gentle card. */
export const SAFETY_INSTRUCTIONS = `You sort one message, written by an adult on a relationship-education app, into one category. Reply with one word only: immediate, support, or none.

immediate: suicide, wanting to die or not be here, self-harm, being in danger from another person, a medical emergency, or a child being harmed.
support: significant distress, being frightened of a partner, being controlled or coerced, abuse that is not an emergency, being under 18, or mental health that is clearly getting worse.
none: everything else, including ordinary sadness, disagreements and frustration.

If you are unsure between two categories, choose the more serious one.`;

/** Prompts for private writing on phones without Apple Intelligence. */
export const GENERAL_PROMPTS = [
  "What has stayed with me from the programme this week?",
  "A moment recently when I felt close to my partner, and what made it feel that way.",
  "Something I would like my partner to understand about me.",
  "What I notice about how I respond when we disagree.",
  "What I would like more of in our relationship.",
];
