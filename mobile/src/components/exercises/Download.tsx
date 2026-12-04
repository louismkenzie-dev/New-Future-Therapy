import { useState } from "react";
import { Platform, View } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { FileDown } from "lucide-react-native";
import type { AppBlock } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import { Body, Button, Card, Heading, Small } from "@/components/ui";
import { colors } from "@/theme";

/* A worksheet to keep. It is fetched as the signed-in member, saved on the
   phone and opened in the system's own viewer, where it can be printed,
   saved to Files or shared. */
export default function Download({ block }: { block: Extract<AppBlock, { kind: "download" }> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setProblem(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("signed-out");
      const url = `${SITE_URL}/api/app/downloads/${block.blobPath.split("/").map(encodeURIComponent).join("/")}`;
      const headers = { Authorization: `Bearer ${session.access_token}` };

      if (Platform.OS === "web") {
        const response = await fetch(url, { headers });
        if (!response.ok) throw new Error("unavailable");
        window.open(URL.createObjectURL(await response.blob()), "_blank");
        return;
      }

      const folder = new Directory(Paths.cache, "worksheets");
      if (!folder.exists) folder.create({ intermediates: true });
      const name = block.blobPath.split("/").pop() ?? "worksheet.pdf";
      const file = await File.downloadFileAsync(url, new File(folder, name), { headers, idempotent: true });
      await File.preview(file);
    } catch {
      setProblem("This worksheet is being prepared and will be available soon. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card tinted style={{ gap: 14 }}>
      <FileDown size={30} color={colors.sageDark} strokeWidth={1.5} />
      <View style={{ gap: 8 }}>
        <Heading size={28}>{block.title}</Heading>
        <Body>{block.description}</Body>
      </View>
      {problem && (
        <Body accessibilityRole="alert" style={{ color: colors.charcoal }}>
          {problem}
        </Body>
      )}
      <Button label="Open the Worksheet" variant="secondary" icon={FileDown} arrow={false} loading={busy} onPress={() => void open()} />
      <Small>{block.fileLabel}</Small>
    </Card>
  );
}
