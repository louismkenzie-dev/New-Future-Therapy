/* The New Future Therapy design system, as tokens for the app. These mirror
   the website's tokens (src/app/globals.css in the repository root) and the
   hard rules in AGENTS.md: warm cream pages, one green family, Cormorant
   Garamond headings, DM Sans for everything else, nothing square. */

export const colors = {
  cream: "#F5F3EF",
  white: "#FFFFFF",
  sage: "#6B8C6F",
  sageLight: "#C4D9C6",
  sagePale: "#EBF2EC",
  sageDark: "#3A5A40",
  greyLight: "#E4E0DB",
  greyMid: "#8C8680",
  charcoal: "#2D2926",
  muted: "#5C5651",
  /** Form validation only. */
  error: "#A3392E",
} as const;

export const fonts = {
  heading: "CormorantGaramond_300Light",
  headingItalic: "CormorantGaramond_300Light_Italic",
  headingMedium: "CormorantGaramond_500Medium",
  body: "DMSans_400Regular",
  bodyMedium: "DMSans_500Medium",
} as const;

export const radius = { input: 8, panel: 12, card: 16, sheet: 24, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, band: 40 } as const;

/** Side gutter on every screen. */
export const gutter = 20;

/** Smallest comfortable touch target. */
export const touch = 48;

/* "Slow exhale": nothing bounces, everything breathes. */
export const motion = {
  duration: 900,
  quick: 350,
  ease: [0.22, 1, 0.36, 1] as const,
  rise: 32,
};

/** Barely-there shadow, used on cards only. */
export const cardShadow = {
  shadowColor: colors.charcoal,
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/** The one stronger shadow, for the hero lesson card. */
export const heroShadow = {
  shadowColor: colors.charcoal,
  shadowOpacity: 0.12,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 10 },
  elevation: 4,
} as const;
