import { Fraunces_400Regular_Italic } from "@expo-google-fonts/fraunces/400Regular_Italic";
import { Fraunces_500Medium } from "@expo-google-fonts/fraunces/500Medium";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider, useStore } from "../src/state/Store";
import { c } from "../src/ui/theme";

/** One screen failing never takes the app down, and never touches saved data. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.paper, padding: 28, justifyContent: "center", gap: 12 }}>
      <Text style={{ fontSize: 22, color: c.ink }}>This screen hit a problem</Text>
      <Text style={{ fontSize: 15, color: c.ink }}>Your garden is saved and nothing was changed. Try again, or go back and open another screen.</Text>
      <Text style={{ fontSize: 12, color: c.ink }}>{String(error?.message ?? "").slice(0, 160)}</Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={{ backgroundColor: c.moss, borderRadius: 99, paddingVertical: 14, alignItems: "center" }}><Text style={{ color: c.card, fontSize: 16 }}>Try again</Text></Pressable>
    </View>
  );
}

function Nav() {
  const { ready } = useStore();
  const [fonts, fontError] = useFonts({ Fraunces_400Regular_Italic, Fraunces_500Medium, Fraunces_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  if (!ready || (!fonts && !fontError)) return <View style={{ flex: 1, backgroundColor: c.paper }} />;
  return <Stack screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: c.paper } }} />;
}

export default function Layout() {
  return <SafeAreaProvider><StoreProvider><StatusBar style="dark" /><Nav /></StoreProvider></SafeAreaProvider>;
}
