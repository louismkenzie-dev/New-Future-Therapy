import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { FormScreen } from "@/components/Form";
import { Body, Button, Card, Small } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { formatBytes, listDownloads, offlineSupported, removeAllDownloads, removeDownload, type SavedLesson } from "@/lib/offline";
import { colors, fonts, touch } from "@/theme";

/* Lessons saved on this phone for watching without a connection. */
export default function Downloads() {
  const [lessons, setLessons] = useState<SavedLesson[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      void listDownloads().then(setLessons);
    }, [])
  );

  const total = (lessons ?? []).reduce((sum, l) => sum + l.bytes, 0);

  return (
    <FormScreen
      eyebrow="Your Account"
      title="Saved for Offline"
      lede="Lessons you have saved to watch without a connection, on this phone only. They are removed when you sign out."
    >
      {!offlineSupported ? (
        <Card tinted>
          <Body>Saving lessons for offline works in the iPhone app.</Body>
        </Card>
      ) : lessons && lessons.length === 0 ? (
        <Card tinted style={{ gap: 12 }}>
          <Body>Nothing saved yet. Open a lesson and choose Save for Offline, under its title.</Body>
          <Button label="Your Programme" variant="secondary" onPress={() => router.navigate("/programme")} />
        </Card>
      ) : (
        <>
          <Card style={{ paddingVertical: 4 }}>
            {(lessons ?? []).map((l, i) => (
              <View key={l.lessonId} style={[styles.row, i < (lessons?.length ?? 0) - 1 && styles.line]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    tap();
                    router.push(`/lesson/${l.lessonId}`);
                  }}
                  style={{ flex: 1, gap: 2, paddingVertical: 12 }}
                >
                  <Small>{l.moduleLabel}</Small>
                  <Text style={styles.title}>{l.title}</Text>
                  <Small>{formatBytes(l.bytes)}</Small>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${l.title}`}
                  onPress={() => {
                    tap();
                    void removeDownload(l.lessonId).then(() => listDownloads().then(setLessons));
                  }}
                  style={styles.remove}
                >
                  <Trash2 size={20} color={colors.muted} strokeWidth={2} />
                </Pressable>
              </View>
            ))}
          </Card>
          {total > 0 && <Small>Using {formatBytes(total)} on this phone.</Small>}
          {(lessons?.length ?? 0) > 1 && (
            <Button
              label="Remove All"
              variant="secondary"
              arrow={false}
              onPress={() => void removeAllDownloads().then(() => setLessons([]))}
            />
          )}
        </>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  line: { borderBottomWidth: 1, borderBottomColor: colors.greyLight },
  title: { fontFamily: fonts.bodyMedium, fontSize: 17, color: colors.charcoal },
  remove: { width: touch, height: touch, alignItems: "center", justifyContent: "center" },
});
