import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CircleCheck, Download } from "lucide-react-native";
import { ProgressBar, Small } from "@/components/ui";
import { friendlyError } from "@/lib/api";
import { tap } from "@/lib/haptics";
import { downloadLesson, isDownloaded, offlineSupported, removeDownload } from "@/lib/offline";
import { colors, fonts, radius } from "@/theme";

/* "Save for offline" on a lesson. The first time anyone saves a lesson the
   website asks for a downloadable copy of its videos; until that is ready
   this keeps trying, quietly, while the lesson is open. */
export default function SaveOffline({ lessonId, hasMedia }: { lessonId: string; hasMedia: boolean }) {
  const [saved, setSaved] = useState(() => isDownloaded(lessonId));
  const [progress, setProgress] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const retry = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (retry.current) clearTimeout(retry.current);
  }, []);

  if (!offlineSupported || !hasMedia) return null;

  async function save() {
    setNote(null);
    setProgress(0);
    try {
      const outcome = await downloadLesson(lessonId, setProgress);
      if (outcome === "saved") {
        setSaved(true);
        setProgress(null);
      } else if (outcome === "preparing") {
        setNote("Getting this lesson ready to download. This can take a few minutes the first time.");
        retry.current = setTimeout(() => void save(), 30_000);
      } else {
        setProgress(null);
        setNote("This lesson cannot be saved for offline yet.");
      }
    } catch (error) {
      setProgress(null);
      setNote(friendlyError(error));
    }
  }

  if (saved) {
    return (
      <View style={styles.row}>
        <CircleCheck size={18} color={colors.sageDark} strokeWidth={2} />
        <Small style={{ flex: 1 }}>Saved for offline</Small>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tap();
            void removeDownload(lessonId).then(() => setSaved(false));
          }}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Remove</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ gap: 8 }}>
      {progress === null || note ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save this lesson for offline"
          disabled={Boolean(note && progress !== null)}
          onPress={() => {
            tap();
            void save();
          }}
          style={({ pressed }) => [styles.row, styles.save, pressed && { backgroundColor: colors.sagePale }]}
        >
          <Download size={18} color={colors.sageDark} strokeWidth={2} />
          <Text style={styles.buttonText}>Save for offline</Text>
        </Pressable>
      ) : (
        <View style={{ gap: 6 }} accessibilityLiveRegion="polite">
          <Small>Saving… {Math.round(progress * 100)}%</Small>
          <ProgressBar value={progress} />
        </View>
      )}
      {note ? <Small>{note}</Small> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  save: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greyLight,
    backgroundColor: colors.white,
  },
  button: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center" },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.sageDark },
});
