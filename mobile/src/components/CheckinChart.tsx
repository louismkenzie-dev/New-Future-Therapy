import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import type { AppCheckin } from "@/lib/api";
import { Small } from "@/components/ui";
import { tap } from "@/lib/haptics";
import { colors, fonts, radius } from "@/theme";

/* Check-ins over time: weekly averages, a calm line for each of you. Not a
   score to beat; a way to notice how things have felt across the weeks. */

const WEEKS = 12;
const HEIGHT = 150;

function monday(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

function weekly(checkins: AppCheckin[], key: "wellbeing" | "connection"): Map<string, number> {
  const sums = new Map<string, { total: number; n: number }>();
  for (const c of checkins) {
    const week = monday(c.date);
    const s = sums.get(week) ?? { total: 0, n: 0 };
    s.total += c[key];
    s.n += 1;
    sums.set(week, s);
  }
  return new Map([...sums].map(([week, s]) => [week, s.total / s.n]));
}

export const SCALES = {
  wellbeing: { question: "How am I?", low: "Struggling", high: "Flourishing" },
  connection: { question: "How are we?", low: "Distant", high: "Connected" },
} as const;

export default function CheckinChart({
  mine,
  partner,
  partnerName,
}: {
  mine: AppCheckin[];
  partner: AppCheckin[];
  partnerName: string | null;
}) {
  const [key, setKey] = useState<"connection" | "wellbeing">("connection");
  const [width, setWidth] = useState(0);

  const own = weekly(mine, key);
  const theirs = weekly(partner, key);
  const weeks = [...new Set([...own.keys(), ...theirs.keys()])].sort().slice(-WEEKS);

  const pad = 10;
  const x = (i: number) => (weeks.length <= 1 ? width / 2 : pad + (i * (width - pad * 2)) / (weeks.length - 1));
  const y = (v: number) => pad + ((5 - v) * (HEIGHT - pad * 2)) / 4;
  const path = (series: Map<string, number>) => {
    let d = "";
    let pen = false;
    weeks.forEach((w, i) => {
      const v = series.get(w);
      if (v === undefined) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      pen = true;
    });
    return d;
  };
  const describe = (series: Map<string, number>, who: string) => {
    const last = weeks.length ? series.get(weeks[weeks.length - 1]) : undefined;
    return last === undefined ? "" : `${who}: ${last.toFixed(1)} out of 5 this week.`;
  };

  const scale = SCALES[key];
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.switch} accessibilityRole="tablist">
        {(["connection", "wellbeing"] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: key === k }}
            onPress={() => {
              tap();
              setKey(k);
            }}
            style={[styles.option, key === k && styles.optionOn]}
          >
            <Text style={[styles.optionText, key === k && { color: colors.sageDark }]}>{SCALES[k].question}</Text>
          </Pressable>
        ))}
      </View>

      {weeks.length === 0 ? (
        <Small>Your check-ins will gather here, week by week.</Small>
      ) : (
        <View
          accessible
          accessibilityLabel={`${scale.question} Weekly averages over ${weeks.length} ${weeks.length === 1 ? "week" : "weeks"}. ${describe(own, "You")} ${partnerName ? describe(theirs, partnerName) : ""}`}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ height: HEIGHT }}
        >
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              {[1, 2, 3, 4, 5].map((v) => (
                <Line key={v} x1={0} x2={width} y1={y(v)} y2={y(v)} stroke={colors.greyLight} strokeWidth={1} />
              ))}
              {theirs.size > 0 && (
                <Path d={path(theirs)} stroke={colors.sage} strokeWidth={2} strokeDasharray="5 5" fill="none" strokeLinecap="round" />
              )}
              <Path d={path(own)} stroke={colors.sageDark} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              {weeks.map((w, i) => {
                const v = own.get(w);
                return v === undefined ? null : <Circle key={w} cx={x(i)} cy={y(v)} r={3.5} fill={colors.sageDark} />;
              })}
            </Svg>
          )}
        </View>
      )}

      <View style={styles.legendRow}>
        <Small>
          {scale.low} to {scale.high}
        </Small>
        <View style={styles.legend}>
          <View style={[styles.key, { backgroundColor: colors.sageDark }]} />
          <Small>You</Small>
          {partnerName && theirs.size > 0 && (
            <>
              <View style={[styles.key, { backgroundColor: colors.sage, marginLeft: 10 }]} />
              <Small>{partnerName}</Small>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: "row", backgroundColor: colors.sagePale, borderRadius: radius.pill, padding: 4 },
  option: { flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  optionOn: { backgroundColor: colors.white },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.muted },
  legendRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 },
  legend: { flexDirection: "row", alignItems: "center", gap: 6 },
  key: { width: 14, height: 3, borderRadius: 2 },
});
