import { useEffect, useState } from "react";
import { Share, Text, View } from "react-native";
import { HeartHandshake, Link2, Send, Unlink } from "lucide-react-native";
import { Field, FormScreen, Message } from "@/components/Form";
import { Loading } from "@/components/States";
import { Body, Button, Card, Eyebrow, Heading, Small } from "@/components/ui";
import { friendlyError, getAccount, sendAccount, type AppAccount } from "@/lib/api";
import { useSession } from "@/lib/session";
import { colors, fonts, radius } from "@/theme";

/* Linking two partners' accounts: create an invitation, accept one, or
   end the link. Each partner keeps a private space either way. */
export default function Partner() {
  const { refreshHome } = useSession();
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [confirmingUnlink, setConfirmingUnlink] = useState(false);

  useEffect(() => {
    getAccount().then(setAccount).catch(setLoadError);
  }, []);

  if (!account) {
    return loadError ? (
      <FormScreen eyebrow="Your Account" title="Your Partner" lede={friendlyError(loadError)}>
        <View />
      </FormScreen>
    ) : (
      <Loading />
    );
  }

  async function run(action: "invite" | "accept" | "unlink") {
    setBusy(action);
    setNote(null);
    try {
      const result = await sendAccount(action === "accept" ? { action, token: token.trim() } : { action });
      setAccount(result.account);
      setNote({ ok: true, text: result.message });
      if (action === "invite") setInviteUrl(result.inviteUrl ?? null);
      else {
        setInviteUrl(null);
        setToken("");
        setConfirmingUnlink(false);
        void refreshHome();
      }
    } catch (error) {
      setNote({ ok: false, text: friendlyError(error) });
    } finally {
      setBusy(null);
    }
  }

  const couple = account.couple;
  const sendInvite = () =>
    inviteUrl &&
    void Share.share({
      message: `I would love us to take the Couples Relationship Programme side by side. This private link joins your account to mine:\n\n${inviteUrl}`,
    });

  return (
    <FormScreen
      eyebrow="Your Account"
      title="Your Partner"
      lede="Each of you keeps your own private space. Only the reflections you each choose to share are visible to the other."
    >
      {couple?.status === "active" ? (
        <Card style={{ gap: 16 }}>
          <HeartHandshake size={28} color={colors.sageDark} strokeWidth={1.5} />
          <Heading size={28}>Linked With {couple.partnerName ?? "Your Partner"}</Heading>
          <Body>You are learning side by side.</Body>
          <Message ok={note?.ok}>{note?.text}</Message>
          {confirmingUnlink ? (
            <>
              <Body style={{ color: colors.charcoal }}>
                Unlinking ends all sharing between your accounts immediately. Nothing either of you
                wrote is deleted. Shared reflections simply become private again. Are you sure?
              </Body>
              <Button label="Yes, Unlink Our Accounts" icon={Unlink} arrow={false} onPress={() => void run("unlink")} loading={busy === "unlink"} />
              <Button label="Keep the Link" variant="quiet" arrow={false} onPress={() => setConfirmingUnlink(false)} />
            </>
          ) : (
            <Button label="Unlink Accounts" variant="secondary" icon={Unlink} arrow={false} onPress={() => setConfirmingUnlink(true)} />
          )}
        </Card>
      ) : couple?.status === "suspended" ? (
        <Card style={{ gap: 12 }}>
          <Heading size={28}>Link Paused</Heading>
          <Body>
            Sharing between your accounts is paused for now. Everything you both wrote is safe, and
            your shared space will return exactly as it was.
          </Body>
        </Card>
      ) : (
        <>
          {account.canInvitePartner && (
            <Card style={{ gap: 16 }}>
              <View style={{ gap: 6 }}>
                <Eyebrow>Invite Your Partner</Eyebrow>
                <Heading size={28}>{couple?.status === "pending" ? "Invitation Waiting" : "Learn Side by Side"}</Heading>
              </View>
              <Body>
                {couple?.status === "pending"
                  ? "Your invitation has not been accepted yet. You can create a fresh link at any time. Each new link replaces the last."
                  : "Create a private invitation link and send it to your partner however you prefer."}
              </Body>
              {inviteUrl && (
                <View style={{ gap: 12 }}>
                  <Text selectable style={styles.link}>
                    {inviteUrl}
                  </Text>
                  <Button label="Send the Invitation" icon={Send} arrow={false} onPress={sendInvite} />
                </View>
              )}
              {busy !== "accept" && <Message ok={note?.ok}>{note?.text}</Message>}
              <Button
                label={inviteUrl || couple?.status === "pending" ? "Create a Fresh Link" : "Create My Invitation Link"}
                variant={inviteUrl ? "quiet" : "primary"}
                icon={Link2}
                arrow={false}
                onPress={() => void run("invite")}
                loading={busy === "invite"}
              />
              {couple?.status === "pending" && (
                <Button label="Cancel the Invitation" variant="quiet" arrow={false} onPress={() => void run("unlink")} loading={busy === "unlink"} />
              )}
            </Card>
          )}

          {couple?.status !== "pending" && (
            <Card tinted style={{ gap: 16 }}>
              <View style={{ gap: 6 }}>
                <Eyebrow>Been Invited?</Eyebrow>
                <Heading size={28}>Accept an Invitation</Heading>
              </View>
              <Body>Paste the invitation link your partner sent you, and your accounts will be linked.</Body>
              <Field
                label="Invitation Link"
                value={token}
                onChangeText={setToken}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Paste the link here"
              />
              {!account.canInvitePartner && <Message ok={note?.ok}>{note?.text}</Message>}
              <Button label="Link Our Accounts" arrow={false} onPress={() => void run("accept")} loading={busy === "accept"} disabled={!token.trim()} />
            </Card>
          )}
        </>
      )}
      <Small style={{ textAlign: "center" }}>
        Whoever you are and however you love, you are welcome here.
      </Small>
    </FormScreen>
  );
}

const styles = {
  link: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.charcoal,
    backgroundColor: colors.sagePale,
    borderRadius: radius.input,
    padding: 14,
    overflow: "hidden" as const,
  },
};
