import { Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeartHandshake, House, MessageCircleHeart, Route, UserRound, type LucideIcon } from "lucide-react-native";
import Onboarding from "@/components/Onboarding";
import { tap } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { colors, fonts, radius } from "@/theme";

/* Five places, always one thumb-reach away. */
const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: "Home", icon: House },
  programme: { label: "Programme", icon: Route },
  together: { label: "Together", icon: HeartHandshake },
  reflect: { label: "Be curious", icon: MessageCircleHeart },
  account: { label: "Account", icon: UserRound },
};

type TabBarProps = NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]> extends (props: infer P) => unknown
  ? P
  : never;

function TabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const Icon = tab.icon;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={() => {
              if (!focused) tap();
              navigateToTab(route.key);
            }}
            style={styles.tab}
          >
            <View style={[styles.pill, focused && styles.pillOn]}>
              <Icon size={22} color={focused ? colors.sageDark : colors.muted} strokeWidth={2} />
            </View>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.label, focused && { color: colors.sageDark, fontFamily: fonts.bodyMedium }]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { home } = useSession();
  // First run: meet the programme and accept the agreement before the tabs.
  if (home?.access.needsAgreement) return <Onboarding />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.cream } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="programme" />
      <Tabs.Screen name="together" />
      <Tabs.Screen name="reflect" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.greyLight,
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  tab: { flex: 1, alignItems: "center", gap: 3, minHeight: 52 },
  pill: {
    width: 56,
    height: 32,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pillOn: { backgroundColor: colors.sagePale },
  label: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
});
