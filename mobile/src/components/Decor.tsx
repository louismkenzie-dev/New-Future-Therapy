import { StyleSheet, View, type DimensionValue } from "react-native";
import { colors } from "@/theme";
import { Leaf } from "./Logo";

/* Soft decoration behind header bands: large pale ellipses and a
   line-veined leaf at low opacity. No patterns, textures or hard gradients. */
export default function Decor({ onDark }: { onDark?: boolean }) {
  const tone = onDark ? "rgba(196,217,198,0.10)" : "rgba(196,217,198,0.38)";
  const ellipse = (size: number, top: DimensionValue, right: DimensionValue) => (
    <View
      style={{
        position: "absolute",
        width: size,
        height: size * 0.82,
        borderRadius: size,
        backgroundColor: tone,
        top,
        right,
      }}
    />
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {ellipse(260, -90, -80)}
      {ellipse(150, 70, -50)}
      <View style={{ position: "absolute", right: 22, bottom: 10, opacity: onDark ? 0.16 : 0.2, transform: [{ rotate: "18deg" }] }}>
        <Leaf height={96} fill={onDark ? colors.sageLight : colors.sage} vein={onDark ? colors.sageDark : colors.sagePale} />
      </View>
    </View>
  );
}
