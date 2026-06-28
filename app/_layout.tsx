import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { PaperProvider, MD3DarkTheme } from "react-native-paper";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAppStore } from "../src/stores/useAppStore";

const SURFACE = "#1A1A2E";
const BACKGROUND = "#0F0F1A";

const paperTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#7C4DFF",
    primaryContainer: "#3D1F8F",
    secondary: "#03DAC6",
    background: BACKGROUND,
    surface: SURFACE,
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level1: "#1E1E30",
      level2: "#22223A",
      level3: "#26264A",
    },
  },
};

export default function RootLayout() {
  const loadAllData = useAppStore((s) => s.loadAllData);

  useEffect(() => {
    loadAllData();
  }, []);

  const modalOptions = (title: string) => ({
    title,
    presentation: "modal" as const,
    headerShown: true,
    headerStyle: { backgroundColor: SURFACE },
    headerTintColor: "#FFFFFF",
    headerTitleStyle: { fontWeight: "700" as const },
  });

  return (
    <SafeAreaProvider>
    <PaperProvider theme={paperTheme}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BACKGROUND } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="expenses/add" options={modalOptions("Harcama Ekle")} />
        <Stack.Screen name="cards/add" options={modalOptions("Kart Ekle")} />
        <Stack.Screen
          name="cards/[id]"
          options={{
            title: "Kart Detayı",
            headerShown: true,
            headerStyle: { backgroundColor: SURFACE },
            headerTintColor: "#FFFFFF",
            headerTitleStyle: { fontWeight: "700" },
          }}
        />
        <Stack.Screen name="installments/add" options={modalOptions("Taksitli Alışveriş Ekle")} />
        <Stack.Screen name="installments/add-existing" options={modalOptions("Devam Eden Taksit Ekle")} />
        <Stack.Screen name="debts/add" options={modalOptions("Borç Ekle")} />
        <Stack.Screen name="cards/pay" options={modalOptions("Kart Borcu Öde")} />
        <Stack.Screen name="cards/add-opening-debt" options={modalOptions("Ekstre Borcu Ekle")} />
      </Stack>
    </PaperProvider>
    </SafeAreaProvider>
  );
}
