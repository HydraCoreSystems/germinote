import { usePathname, useRouter } from "expo-router";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Feature, FEATURE_PITCH } from "../core/plan";
import { addDays, long } from "../core/date";
import { useStore } from "../state/Store";
import { c, font } from "./theme";

export function T({ children, k = "body", color, style, lines }: { children: React.ReactNode; k?: keyof typeof type; color?: string; style?: object; lines?: number }) {
  return <Text numberOfLines={lines} style={[type[k], color ? { color } : null, style]}>{children}</Text>;
}
const type = StyleSheet.create({
  hero: { fontFamily: font.display, fontSize: 34, lineHeight: 39, color: c.ink },
  title: { fontFamily: font.display, fontSize: 22, lineHeight: 27, color: c.ink },
  head: { fontFamily: font.serif, fontSize: 17, lineHeight: 22, color: c.ink },
  body: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: c.ink },
  small: { fontFamily: font.body, fontSize: 12.5, lineHeight: 17, color: c.soft },
  label: { fontFamily: font.bold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase", color: c.soft },
  big: { fontFamily: font.display, fontSize: 44, lineHeight: 48, color: c.ink },
  num: { fontFamily: font.display, fontSize: 26, lineHeight: 30, color: c.ink },
  quote: { fontFamily: font.italic, fontSize: 14.5, lineHeight: 21, color: c.soft },
});

export function PlanPill() {
  const { pro } = useStore(), router = useRouter();
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push("/paywall")} style={[s.planPill, { backgroundColor: pro ? c.moss : c.sunSoft }]}>
      <Text style={{ fontFamily: font.bold, fontSize: 12, color: pro ? c.card : "#6B4A05" }}>{pro ? "Pro" : "Free plan"}</Text>
    </Pressable>
  );
}

const TABS: [string, string, string][] = [
  ["/", "Today", "M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M17.5 6.5l-1.4 1.4M7.9 16.1l-1.4 1.4M12 8.5a3.5 3.5 0 1 0 .01 0z"],
  ["/calendar", "Season", "M5 6h14v13H5zM5 10h14M9 4v4M15 4v4"],
  ["/grow", "Grow", "M12 20v-8M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5zM7 20h10"],
  ["/hydro", "Hydro", "M12 3.5c4 5 6 7.8 6 10.8a6 6 0 0 1-12 0c0-3 2-5.8 6-10.8z"],
  ["/more", "More", "M5 7h14M5 12h14M5 17h14"],
];

export function Screen({ title, sub, back, children, header, tabs = !back }: { title?: string; sub?: string; back?: boolean; children: React.ReactNode; header?: React.ReactNode; tabs?: boolean }) {
  const inset = useSafeAreaInsets(), router = useRouter(), path = usePathname(), { saveError } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      {saveError ? <View style={{ backgroundColor: c.berry, paddingTop: inset.top + 8, paddingBottom: 8, paddingHorizontal: 18 }} accessibilityRole="alert"><T color="#fff">{saveError}</T></View> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 + (tabs ? 0 : inset.bottom) }}>
        {header}
        <View style={{ paddingHorizontal: 18, paddingTop: header ? 14 : inset.top + 12, gap: 12 }}>
          {!header && (
            <View style={s.row}>
              {back ? <Pill label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} /> : <View />}
              <PlanPill />
            </View>
          )}
          {title && <View><T k="hero">{title}</T>{sub ? <T k="quote">{sub}</T> : null}</View>}
          {children}
        </View>
      </ScrollView>
      {tabs && (
        <View style={[s.tabs, { paddingBottom: inset.bottom + 8 }]}>
          {TABS.map(([href, label, d]) => {
            const on = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Pressable key={href} accessibilityRole="tab" accessibilityLabel={label} onPress={() => router.replace(href as never)} style={{ flex: 1, alignItems: "center", gap: 2 }}>
                <View style={[s.tabIcon, on && { backgroundColor: c.mossSoft }]}><Svg width={22} height={22} viewBox="0 0 24 24"><Path d={d} stroke={on ? c.moss : c.soft} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
                <Text style={{ fontFamily: on ? font.bold : font.medium, fontSize: 11, color: on ? c.moss : c.soft }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function Card({ children, onPress, tone, style }: { children: React.ReactNode; onPress?: () => void; tone?: "moss" | "frost" | "berry" | "sun"; style?: ViewStyle }) {
  const bg = tone ? c[`${tone}Soft`] : c.card;
  const body = <View style={[s.card, { backgroundColor: bg, borderColor: tone ? bg : c.line }, style]}>{children}</View>;
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>{body}</Pressable> : body;
}

export function Pill({ label, on, onPress, tone = "moss" }: { label: string; on?: boolean; onPress?: () => void; tone?: "moss" | "frost" | "berry" | "sun" }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.pill, { backgroundColor: on ? c[tone] : c.card, borderColor: on ? c[tone] : c.line }]}>
      <Text style={{ fontFamily: font.medium, fontSize: 13, color: on ? c.card : c.ink }}>{label}</Text>
    </Pressable>
  );
}
export const Pills = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;

export function Button({ label, onPress, ghost, disabled }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, ghost && { backgroundColor: "transparent", borderColor: c.moss, borderWidth: 1.5 }, { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }]}>
      <Text style={{ fontFamily: font.bold, fontSize: 15, color: ghost ? c.moss : c.card }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChange, numeric, placeholder }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean; placeholder?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 110, gap: 4 }}>
      <T k="label">{label}</T>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} keyboardType={numeric ? "decimal-pad" : "default"} placeholder={placeholder} placeholderTextColor="#A7A391" style={s.input} />
    </View>
  );
}

export function DayStepper({ label, day, onChange }: { label: string; day: string; onChange: (d: string) => void }) {
  return (
    <View style={{ gap: 4 }}>
      <T k="label">{label}</T>
      <View style={[s.row, { gap: 6 }]}>
        <Pill label="Week back" onPress={() => onChange(addDays(day, -7))} /><Pill label="Day back" onPress={() => onChange(addDays(day, -1))} />
        <Pill label="Day on" onPress={() => onChange(addDays(day, 1))} />
      </View>
      <T k="head">{long(day)}</T>
    </View>
  );
}

export const Row = ({ children, gap = 10, style }: { children: React.ReactNode; gap?: number; style?: ViewStyle }) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
export const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <View style={{ gap: 8, marginTop: 6 }}><T k="label">{title}</T>{children}</View>;

export function Stat({ value, label, color }: { value: string; label: string; color?: string }) {
  return <View style={{ flex: 1 }}><T k="num" color={color}>{value}</T><T k="small">{label}</T></View>;
}

export function Check({ text, on, onPress }: { text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={[s.row, { justifyContent: "flex-start", gap: 10, paddingVertical: 5 }]}>
      <View style={[s.box, on && { backgroundColor: c.moss, borderColor: c.moss }]}>{on && <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 13l4 4 10-10" stroke={c.card} strokeWidth={3} fill="none" /></Svg>}</View>
      <T style={{ flex: 1 }}>{text}</T>
    </Pressable>
  );
}

/** A gate always says what it does and what it costs. Saved work stays visible around it. */
export function Locked({ feature }: { feature: Feature }) {
  const router = useRouter(), { line } = useStore();
  return (
    <Card tone="sun" onPress={() => router.push("/paywall")}>
      <T k="label" color="#6B4A05">Pro</T>
      <T>{FEATURE_PITCH[feature]}</T>
      <T k="small" color="#6B4A05">{line}. Tap to see Pro.</T>
    </Card>
  );
}
/** `keep` is what the grower already saved. It stays on screen without Pro; only new Pro work sits behind the gate. */
export function Pro({ feature, children, keep }: { feature: Feature; children: React.ReactNode; keep?: React.ReactNode }) {
  const { pro } = useStore();
  return pro ? <>{children}</> : <>{keep}<Locked feature={feature} /></>;
}

const s = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  planPill: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 99 },
  card: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 6 },
  pill: { borderRadius: 99, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 8 },
  button: { backgroundColor: c.moss, borderRadius: 99, paddingVertical: 14, alignItems: "center" },
  input: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontFamily: font.body, fontSize: 15, color: c.ink },
  tabs: { flexDirection: "row", backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 },
  tabIcon: { paddingHorizontal: 14, paddingVertical: 3, borderRadius: 99 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.card, alignItems: "center", justifyContent: "center" },
});
