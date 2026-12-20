import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import { colors, fonts } from "@/theme";

/* Paragraphs separated by blank lines; a paragraph whose lines all begin
   "- " is a list; words between double stars show in bold, and words
   between single stars in italics. The same conventions as the website's
   lesson text. */

export function withBold(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, i) =>
    part.length > 4 && part.startsWith("**") && part.endsWith("**") ? (
      <Text key={i} style={styles.bold}>
        {part.slice(2, -2)}
      </Text>
    ) : part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
      <Text key={i} style={{ fontStyle: "italic" }}>
        {part.slice(1, -1)}
      </Text>
    ) : (
      part
    )
  );
}

export default function RichText({
  body,
  long,
  style,
}: {
  body: string;
  /** Long-form prose: 18px with generous line height. */
  long?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const text = [styles.text, long && styles.long, style];
  const paragraphs = body.split("\n\n").filter((p) => p.trim() !== "");
  return (
    <View style={{ gap: long ? 18 : 12 }}>
      {paragraphs.map((para, i) => {
        const lines = para.split("\n");
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <View key={i} style={{ gap: 10 }}>
              {lines.map((line, j) => (
                <View key={j} style={styles.item}>
                  <View style={[styles.dash, long && { marginTop: 15 }]} />
                  <Text style={[text, { flex: 1 }]}>{withBold(line.slice(2))}</Text>
                </View>
              ))}
            </View>
          );
        }
        return (
          <Text key={i} style={text}>
            {withBold(para)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 26, color: colors.muted },
  long: { fontSize: 18, lineHeight: 32 },
  bold: { fontFamily: fonts.bodyMedium, color: colors.charcoal },
  item: { flexDirection: "row", gap: 12 },
  dash: { width: 18, height: 2, borderRadius: 1, backgroundColor: colors.sage, marginTop: 12 },
});
