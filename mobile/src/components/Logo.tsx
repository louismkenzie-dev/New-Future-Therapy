import { StyleSheet, Text, View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { colors, fonts } from "@/theme";

/* The brand logo: line-veined leaf beside the stacked "NewFuture / THERAPY"
   wordmark. Same drawing as the website's Logo component. */

export function Leaf({ height, fill, vein }: { height: number; fill: string; vein: string }) {
  return (
    <Svg height={height} width={(height * 180) / 220} viewBox="0 0 180 220" fill="none">
      <Path d="M90 200 C20 150 10 80 90 20 C170 80 160 150 90 200Z" fill={fill} />
      <Line x1="90" y1="200" x2="90" y2="20" stroke={vein} strokeWidth={3} />
      <Line x1="90" y1="120" x2="50" y2="80" stroke={vein} strokeWidth={2.5} />
      <Line x1="90" y1="140" x2="130" y2="100" stroke={vein} strokeWidth={2.5} />
      <Line x1="90" y1="160" x2="55" y2="130" stroke={vein} strokeWidth={2.5} />
      <Line x1="90" y1="100" x2="125" y2="70" stroke={vein} strokeWidth={2.5} />
    </Svg>
  );
}

export default function Logo({ onDark = false, scale = 1 }: { onDark?: boolean; scale?: number }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="New Future Therapy"
      style={[styles.row, { gap: 10 * scale }]}
    >
      <Leaf
        height={38 * scale}
        fill={onDark ? colors.sageLight : colors.sageDark}
        vein={onDark ? colors.charcoal : colors.cream}
      />
      <View>
        <Text
          allowFontScaling={false}
          style={[styles.name, { fontSize: 24 * scale, lineHeight: 26 * scale }, onDark && { color: colors.cream }]}
        >
          NewFuture
        </Text>
        <Text
          allowFontScaling={false}
          style={[styles.sub, { fontSize: 12 * scale, letterSpacing: 2.4 * scale }, onDark && { color: colors.sageLight }]}
        >
          THERAPY
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  name: { fontFamily: "CormorantGaramond_600SemiBold", color: colors.sageDark },
  sub: { fontFamily: fonts.body, color: colors.muted, marginTop: -1 },
});
