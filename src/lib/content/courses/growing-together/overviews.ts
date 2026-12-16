import type { ModuleOverview } from "../types";

/* Each module's overview for people choosing what to buy, word for word
   from Laura and Esther's "Benefits and Key Learning" document (16 Dec
   2026). Shown on the programme page ("See What This Module Offers") and on
   a locked module. Edit here, not in the module files, so the document and
   the site stay easy to compare. */

const AUDIENCE = "Individuals and couples who:";

export const OVERVIEWS: Record<
  | "introduction"
  | "your-relationship-journey"
  | "nervous-system"
  | "attachment"
  | "communication"
  | "sex-and-intimacy"
  | "boundaries-privacy-and-secrecy"
  | "bringing-it-all-together",
  ModuleOverview
> = {
  introduction: {
    tagline:
      "Create the foundations for working through the programme with curiosity, respect and a greater understanding of what you hope to achieve, whether you are completing it individually or alongside your partner.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Want to invest in their relationship or better understand themselves within relationships.",
      "Struggle to have open and honest conversations.",
      "Find difficult conversations quickly escalate.",
      "Have different expectations or hopes for their relationship.",
      "Want to create a more supportive environment for exploring relationship challenges.",
    ],
    whatYouWillLearn: [
      "Understand what the programme is and what it is not.",
      "Approach yourself and your partner with respect and curiosity.",
      "Recognise and respect differences in experiences, needs and perspectives.",
      "Understand the importance of individual reflection, privacy and personal choice.",
      "Establish shared ground rules for working through the programme.",
      "Recognise when it may be helpful to pause a conversation.",
    ],
    helpHeading: "How This Introduction Can Help",
    howItCanHelp: [
      "Establish realistic and shared expectations.",
      "Create a more supportive environment for meaningful conversations.",
      "Reduce pressure, judgement and defensiveness.",
      "Recognise and communicate individual needs.",
      "Develop a commitment to investing in your personal and relationship growth.",
    ],
    whatsIncluded: [
      "A welcome video from Laura and Esther.",
      "An introduction to the programme and how to use it.",
      "Guidance on approaching individual and shared activities.",
      "Questions For You to explore your personal needs and expectations.",
      "Questions Together to establish shared ground rules.",
      "Guidance on recognising when to pause and how to return to conversations.",
    ],
    closing:
      "Create the foundations for a relationship journey built on respect, curiosity, understanding and connection.",
  },

  "your-relationship-journey": {
    tagline:
      "Take time to reflect on your relationship history, rediscover what brought you together, explore how your relationship has evolved and consider where you are today.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Feel disconnected or have lost their sense of closeness.",
      "Feel they have grown apart over time.",
      "Have become caught up in everyday responsibilities.",
      "Feel unappreciated or taken for granted.",
      "Want to reconnect and better understand their relationship.",
      "Want to recognise and build upon existing relationship strengths.",
    ],
    whatYouWillLearn: [
      "Explore what initially attracted you to each other.",
      "Recognise how your relationship has changed over time.",
      "Understand how shared experiences and life events have shaped your relationship.",
      "Appreciate your different perspectives and memories.",
      "Identify your relationship strengths, challenges and current needs.",
      "Develop a regular relationship check-in.",
      "Explore tools to support your learning throughout the programme.",
    ],
    howItCanHelp: [
      "Rediscover what you value about each other.",
      "Develop greater appreciation and understanding.",
      "Create opportunities for meaningful conversations.",
      "Recognise how your relationship has evolved.",
      "Understand where you are in your relationship today.",
      "Build a foundation for renewed emotional connection.",
    ],
    whatsIncluded: [
      "Four guided learning sections.",
      "Educational videos and interactive learning content.",
      "Questions For You and Questions Together.",
      "Practical, printable reflection worksheets.",
      "A guided relationship check-in.",
      "An introduction to your Personal Journal.",
      "AI-supported reflection opportunities.",
      "Tools to support your learning throughout the programme.",
    ],
    closing: "Explore your past, understand your present and consider what you want for your future together.",
  },

  "nervous-system": {
    tagline:
      "Explore what may be happening beneath your emotional reactions and discover practical ways to support yourself and your partner during moments of activation, overwhelm and disconnection.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Find themselves having the same arguments.",
      "Become defensive, anxious, overwhelmed or shut down.",
      "Struggle to communicate during conflict.",
      "Feel misunderstood or disconnected from their partner.",
      "Find it difficult to reconnect after disagreements.",
      "Want to better understand their emotional and physical responses.",
    ],
    whatYouWillLearn: [
      "Explore Polyvagal Theory as a framework for understanding nervous system responses.",
      "Recognise fight, flight and shutdown responses.",
      "Understand how your nervous system may respond to cues from inside, outside and in between.",
      "Explore what may be happening beneath your own and your partner’s behaviour.",
      "Recognise how protective responses can influence each other.",
      "Understand self-regulation and co-regulation.",
      "Identify what helps you move towards a greater sense of safety and connection.",
    ],
    howItCanHelp: [
      "Reduce blame and misunderstandings.",
      "Recognise and interrupt unhelpful relationship patterns.",
      "Develop greater self-awareness and compassion.",
      "Recognise when you may need to pause a difficult conversation.",
      "Communicate your needs with greater understanding.",
      "Develop practical ways to support regulation and reconnection.",
    ],
    whatsIncluded: [
      "Three guided learning sections.",
      "Educational videos and interactive learning content.",
      "An introduction to the nervous system ladder.",
      "Individual nervous system mapping.",
      "Questions For You and Questions Together.",
      "Practical regulation and co-regulation exercises.",
      "A guided breathing exercise.",
      "A personalised regulation and reconnection plan.",
    ],
    closing: "Move away from blame and towards understanding, curiosity and connection.",
  },

  attachment: {
    tagline:
      "Explore how your attachment strategies may influence the way you experience closeness, emotional security, conflict and disconnection. Develop a greater understanding of yourself, your partner and the patterns that develop between you.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Want to understand their attachment strategies.",
      "Experience recurring patterns of conflict or disconnection.",
      "Find themselves seeking reassurance or withdrawing when things become difficult.",
      "Experience fears around rejection, abandonment or losing their independence.",
      "Want to understand how past experiences may influence their current relationships.",
      "Want to develop greater emotional security and connection.",
    ],
    whatYouWillLearn: [
      "How attachment strategies develop and evolve throughout our lives.",
      "How secure, anxious and avoidant attachment strategies may show up in relationships.",
      "How past experiences can influence your emotional responses.",
      "How protective responses can interact and create recurring attachment cycles.",
      "How to distinguish between facts, feelings and fears.",
      "How to recognise and communicate underlying emotional needs.",
      "How greater security can develop through consistency, reliability, honesty, boundaries and repair.",
    ],
    howItCanHelp: [
      "Develop greater self-awareness and emotional understanding.",
      "Recognise recurring relationship patterns.",
      "Move away from judgement, blame and attachment labels.",
      "Communicate your feelings and needs with greater clarity.",
      "Develop more flexible responses during moments of conflict or disconnection.",
      "Build greater compassion, emotional security and connection.",
    ],
    whatsIncluded: [
      "Eight guided learning sections.",
      "Educational videos and interactive learning content.",
      "An attachment reflection quiz designed to encourage self-awareness rather than provide a diagnosis.",
      "Questions For You and Questions Together.",
      "Practical, printable reflection worksheets.",
      "An exercise to help you map your attachment cycle.",
      "A practical Facts, Feelings and Fears reflection tool.",
    ],
    closing:
      "Move away from labelling each other and towards understanding yourself, your partner and what happens between you.",
  },

  communication: {
    tagline:
      "Explore how the way you communicate can influence your relationship. Learn to recognise unhelpful communication patterns, express your needs, listen with greater understanding and find ways to repair and reconnect when conversations become difficult.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Find themselves having the same arguments.",
      "Feel unheard, misunderstood or dismissed.",
      "Struggle to express their feelings and needs.",
      "Become defensive or withdraw during difficult conversations.",
      "Feel criticism, resentment or frustration has built up over time.",
      "Find it difficult to resolve disagreements or reconnect afterwards.",
      "Want to strengthen their everyday communication and emotional connection.",
    ],
    whatYouWillLearn: [
      "Understand why communication is about more than talking and listening.",
      "Explore the Emotional Bank Account and the importance of everyday interactions.",
      "Recognise the role of appreciation in nurturing your relationship.",
      "Identify recurring communication and conflict patterns.",
      "Recognise criticism, contempt, defensiveness and stonewalling through the Four Horsemen framework.",
      "Explore healthier alternatives to unhelpful communication habits.",
      "Learn how to express your feelings and needs without blame.",
      "Develop your ability to listen to understand rather than respond.",
      "Understand the importance of repair, meaningful apologies and accepting influence.",
      "Explore how humour and playfulness can support connection.",
    ],
    howItCanHelp: [
      "Develop greater awareness of your communication habits.",
      "Reduce misunderstandings, criticism and defensiveness.",
      "Communicate your feelings, needs and concerns more effectively.",
      "Create opportunities for both partners to feel heard and understood.",
      "Navigate differences without needing to agree on everything.",
      "Recognise when to pause and return to difficult conversations.",
      "Develop greater appreciation and emotional connection.",
      "Build your ability to repair and reconnect following disagreements.",
    ],
    whatsIncluded: [
      "Educational videos and guided learning sections.",
      "Interactive learning content and practical relationship examples.",
      "Questions For You and Questions Together.",
      "Practical, printable reflection worksheets.",
      "Exercises to explore appreciation and your Emotional Bank Account.",
      "Guidance on recognising and changing unhelpful communication habits.",
      "Practical speaking and listening exercises.",
      "Guidance on expressing your feelings and needs.",
      "Tools to support repair and reconnection.",
    ],
    closing:
      "You do not need to agree on everything to learn how to understand, respect and communicate with each other differently.",
  },

  "sex-and-intimacy": {
    tagline:
      "Develop a greater understanding of your sexual beliefs, expectations, desire and experiences of intimacy. Explore what influences your sexual wellbeing and discover ways to create intimacy that feels meaningful, respectful and freely chosen.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Experience different levels or patterns of sexual desire.",
      "Feel emotionally or physically disconnected.",
      "Struggle to talk openly about sex, pleasure and intimacy.",
      "Experience pressure, guilt, shame or anxiety around sex.",
      "Feel rejected or misunderstood within their intimate relationship.",
      "Find that affection has become associated with sexual expectations.",
      "Have experienced changes in desire through different stages of life.",
      "Want to better understand their own sexuality and that of their partner.",
      "Want to explore intimacy without pressure or performance expectations.",
    ],
    whatYouWillLearn: [
      "Understand where your sexual beliefs and expectations come from.",
      "Recognise how past experiences, cultural messages and societal expectations may influence your sexuality.",
      "Explore the Dual Control Model of sexual response through accelerators and brakes.",
      "Understand how context can influence sexual desire.",
      "Recognise the differences between spontaneous and responsive desire.",
      "Understand the distinction between desire, arousal, willingness and consent.",
      "Explore the importance of affection and non-sexual touch.",
      "Recognise how you interpret and judge your own sexual experiences.",
      "Move away from assumptions about what a sexual relationship should look like.",
      "Explore the importance of pleasure, personal choice and mutual respect.",
      "Consider what kind of intimacy feels meaningful to you and your partner.",
    ],
    howItCanHelp: [
      "Develop greater understanding of differences in sexual desire.",
      "Reduce shame, judgement and misunderstandings.",
      "Communicate more openly about intimacy, preferences and boundaries.",
      "Recognise what supports or inhibits your experience of desire.",
      "Move away from pressure, obligation and performance expectations.",
      "Create opportunities for affection without sexual expectations.",
      "Develop greater compassion towards yourself and your partner.",
      "Explore ways of responding respectfully when your needs differ.",
      "Create your own understanding of a fulfilling intimate relationship.",
    ],
    whatsIncluded: [
      "Seven guided learning sections.",
      "Educational videos and interactive learning content.",
      "Questions For You and Questions Together.",
      "Practical, printable reflection worksheets.",
      "Guided exploration of your sexual beliefs and messages.",
      "A personalised accelerators and brakes exercise.",
      "A sexual desire context-mapping exercise.",
      "Reflections on spontaneous and responsive desire.",
      "A guided, optional non-sexual touch exercise.",
      "Opportunities to explore pleasure, affection and connection.",
      "A shared reflection on your way forward.",
    ],
    closing:
      "Move away from pressure, performance and expectations, and towards curiosity, understanding, pleasure and choice.",
  },

  "boundaries-privacy-and-secrecy": {
    tagline:
      "Explore how healthy boundaries, personal privacy and honesty can support trust, individuality and connection within your relationship. Develop a greater understanding of your own needs, your partner’s needs and the importance of creating shared relationship agreements.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Find it difficult to recognise or communicate their boundaries.",
      "Struggle to say no without experiencing guilt.",
      "Feel responsible for their partner’s emotions or wellbeing.",
      "Find it difficult to balance individuality and togetherness.",
      "Have different expectations around privacy and openness.",
      "Experience disagreements about phones, messages, passwords or social media.",
      "Struggle to understand the difference between boundaries and control.",
      "Want to explore how honesty, privacy and trust can coexist.",
      "Want to develop clearer relationship expectations and agreements.",
    ],
    whatYouWillLearn: [
      "Understand what boundaries are and what they are not.",
      "Recognise different types of boundaries within your relationship.",
      "Understand the difference between a request, a boundary and controlling behaviour.",
      "Recognise emotional and physical cues that may indicate a need to explore your boundaries.",
      "Understand why communicating boundaries can sometimes feel difficult.",
      "Explore how to communicate and respect each other’s boundaries.",
      "Recognise the difference between personal privacy and potentially harmful secrecy.",
      "Understand how secrecy may undermine trust and informed relationship choices.",
      "Explore why people may find it difficult to be honest.",
      "Develop shared expectations around privacy, honesty and openness.",
      "Understand how individuality and emotional connection can coexist.",
    ],
    howItCanHelp: [
      "Develop greater awareness of your personal needs and limits.",
      "Communicate boundaries with greater clarity and confidence.",
      "Reduce misunderstandings around privacy and personal space.",
      "Recognise and respect differences in expectations.",
      "Move away from assumptions, pressure and controlling behaviours.",
      "Create opportunities for more open and honest conversations.",
      "Develop shared relationship agreements.",
      "Support greater trust, mutual respect and personal autonomy.",
      "Explore how to remain connected without losing your sense of who you are.",
    ],
    whatsIncluded: [
      "Three guided learning sections.",
      "Educational videos and interactive learning content.",
      "Questions For You and Questions Together.",
      "Practical, printable reflection worksheets.",
      "Interactive examples exploring boundaries and control.",
      "Relationship scenarios exploring privacy and secrecy.",
      "Guided reflections on your personal boundaries and expectations.",
      "Conversations to help you develop shared relationship agreements.",
      "A closing reflection on balancing individuality, honesty, trust and connection.",
    ],
    closing:
      "Create a relationship where you can both feel free to be yourselves, safe enough to be honest and secure enough to trust each other.",
  },

  "bringing-it-all-together": {
    tagline:
      "Take time to reflect on everything you have explored throughout the programme, recognise what you have learnt and consider how you can continue to nurture your personal and relationship growth.",
    audienceIntro: AUDIENCE,
    whoWouldBenefit: [
      "Want to reflect on their learning throughout the programme.",
      "Want to recognise changes in their understanding of themselves and their relationship.",
      "Want to turn their learning into everyday relationship habits.",
      "Want to continue developing healthier ways of responding to difficulties.",
      "Want to identify what matters most to them moving forward.",
      "Want to continue investing in their relationship beyond the programme.",
    ],
    whatYouWillLearn: [
      "Recognise the connections between the different topics explored throughout the programme.",
      "Understand how your experiences, nervous system responses and attachment strategies may influence your relationships.",
      "Reflect on the communication, regulation and reconnection tools you have explored.",
      "Recognise the importance of personal choice, boundaries, honesty and mutual respect.",
      "Identify what you want to continue practising.",
      "Understand that relationship growth is an ongoing process rather than a destination.",
    ],
    helpHeading: "How This Final Section Can Help",
    howItCanHelp: [
      "Recognise your personal learning and development.",
      "Identify the tools and strategies that feel most helpful to you.",
      "Develop greater awareness of recurring relationship patterns.",
      "Recognise opportunities to respond differently when difficulties arise.",
      "Create a shared intention to continue learning and growing.",
      "Make space for ongoing conversations, appreciation and connection.",
      "Consider what you want to take into the next chapter of your life or relationship.",
    ],
    whatsIncluded: [
      "A guided summary of the six modules.",
      "Questions For You to reflect on your personal learning.",
      "Questions Together to explore your way forward.",
      "Guidance on continuing to use the tools introduced throughout the programme.",
      "A closing message from Laura and Esther.",
    ],
    closing:
      "Building a healthy, fulfilling relationship is not something you achieve once. It is something you continue to create together.",
  },
};
