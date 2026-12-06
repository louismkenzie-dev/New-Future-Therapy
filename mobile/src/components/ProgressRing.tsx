import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, fonts } from "@/theme";

/* Progress as a quiet ring with the figure inside. */
export default function ProgressRing({
  value,
  size = 84,
  onDark,
}: {
  value: number;
  size?: number;
  onDark?: boolean;
}) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${Math.round(pct * 100)} percent complete`}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={onDark ? "rgba(245,243,239,0.18)" : colors.sagePale}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={onDark ? colors.sageLight : colors.sage}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          fill="none"
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.centre]}>
        <Text allowFontScaling={false} style={[styles.figure, { fontSize: size * 0.22 }, onDark && { color: colors.cream }]}>
          {Math.round(pct * 100)}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: "center", justifyContent: "center" },
  /* DM Sans lining figures: the serif's old-style figures sat at uneven
     heights and never looked centred in the ring. */
  figure: { fontFamily: fonts.bodyMedium, fontVariant: ["lining-nums", "tabular-nums"], includeFontPadding: false, color: colors.charcoal },
});
