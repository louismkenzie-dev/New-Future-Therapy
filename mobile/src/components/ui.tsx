import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, { Easing, FadeInDown, ReduceMotion } from "react-native-reanimated";
import { ArrowRight, type LucideIcon } from "lucide-react-native";
import { cardShadow, colors, fonts, motion, radius, space, touch } from "@/theme";
import { tap } from "@/lib/haptics";

/* The few building blocks every screen is made from. */

/** Tracked uppercase label. Sage-dark on light backgrounds (AA contrast),
   sage-light on dark bands. */
export function Eyebrow({ children, onDark, style }: { children: ReactNode; onDark?: boolean; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.eyebrow, onDark && { color: colors.sageLight }, style]} maxFontSizeMultiplier={1.4}>
      {children}
    </Text>
  );
}

/** Cormorant Garamond, light. */
export function Heading({
  children,
  size = 34,
  style,
  ...rest
}: TextProps & { size?: number }) {
  return (
    <Text
      accessibilityRole="header"
      {...rest}
      style={[styles.heading, { fontSize: size, lineHeight: Math.round(size * 1.12) }, style]}
    >
      {children}
    </Text>
  );
}

/** DM Sans body copy, 16px and never smaller. */
export function Body({ children, style, ...rest }: TextProps) {
  return (
    <Text {...rest} style={[styles.body, style]}>
      {children}
    </Text>
  );
}

export function Small({ children, style, ...rest }: TextProps) {
  return (
    <Text {...rest} style={[styles.small, style]}>
      {children}
    </Text>
  );
}

/** White card on cream: 16px corners, hairline border, barely-there shadow. */
export function Card({
  children,
  tinted,
  style,
}: {
  children: ReactNode;
  tinted?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, tinted && styles.cardTinted, style]}>{children}</View>;
}

/** Pill button. Large enough to hit with a thumb; colour shifts on press,
   never scales. Most carry a trailing arrow. */
export function Button({
  label,
  onPress,
  variant = "primary",
  arrow = true,
  icon: Icon,
  loading,
  disabled,
  style,
  labelColor,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "quiet" | "onDark";
  arrow?: boolean;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** For a quiet button on a dark band. */
  labelColor?: string;
}) {
  const fg = labelColor ?? (variant === "primary" ? colors.cream : colors.sageDark);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && { backgroundColor: pressed ? colors.charcoal : colors.sageDark },
        variant === "secondary" && {
          backgroundColor: pressed ? colors.sagePale : colors.white,
          borderWidth: 1,
          borderColor: pressed ? colors.sageLight : colors.greyLight,
        },
        variant === "quiet" && { backgroundColor: pressed ? colors.sagePale : "transparent" },
        variant === "onDark" && { backgroundColor: pressed ? colors.sageLight : colors.cream },
        (disabled || loading) && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {Icon && <Icon size={18} color={fg} strokeWidth={2} />}
          <Text
            style={[styles.buttonLabel, { color: fg }]}
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {label}
          </Text>
          {arrow && <ArrowRight size={18} color={fg} strokeWidth={2} />}
        </>
      )}
    </Pressable>
  );
}

/** Scroll-in reveal: fade and a 32px rise over 0.9s. Switched off
   automatically when the phone asks for reduced motion. */
export function Reveal({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      style={style}
      entering={FadeInDown.duration(motion.duration)
        .delay(delay)
        .easing(Easing.bezier(...motion.ease))
        .withInitialValues({ opacity: 0, transform: [{ translateY: motion.rise }] })
        .reduceMotion(ReduceMotion.System)}
    >
      {children}
    </Animated.View>
  );
}

/** Thin sage dash that opens area cards and module headers. */
export function Dash({ onDark }: { onDark?: boolean }) {
  return <View style={[styles.dash, onDark && { backgroundColor: colors.sageLight }]} />;
}

export function ProgressBar({ value, onDark }: { value: number; onDark?: boolean }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={[styles.track, onDark && { backgroundColor: "rgba(245,243,239,0.18)" }]}
    >
      <View
        style={[
          styles.fill,
          { width: `${pct * 100}%` },
          onDark && { backgroundColor: colors.sageLight },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 2.6,
    textTransform: "uppercase",
    color: colors.sageDark,
  },
  /* Lining figures: Cormorant's default old-style figures sit at uneven
     heights ("Part 1" looked like "Part I"); its lnum feature lines them up. */
  heading: { fontFamily: fonts.heading, color: colors.charcoal, fontVariant: ["lining-nums"] },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 26, color: colors.muted },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greyLight,
    padding: space.xxl,
    ...cardShadow,
  },
  cardTinted: {
    backgroundColor: colors.sagePale,
    borderColor: "rgba(196,217,198,0.5)",
    shadowOpacity: 0,
    elevation: 0,
  },
  button: {
    minHeight: 56,
    borderRadius: radius.pill,
    paddingHorizontal: space.xxl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    minWidth: touch,
  },
  buttonLabel: { fontFamily: fonts.bodyMedium, fontSize: 16, flexShrink: 1 },
  dash: { width: 32, height: 2, borderRadius: 1, backgroundColor: colors.sage },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.sagePale, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: colors.sage },
});
