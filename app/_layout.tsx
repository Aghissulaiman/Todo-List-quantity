import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        {/* Halaman utama - ganti TodoList jadi index */}
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
            title: "Home",
          }}
        />

        {/* Halaman create note */}
        <Stack.Screen
          name="create"
          options={{
            headerShown: false,
            presentation: "modal",
          }}
        />

        {/* Halaman detail note dengan dynamic route */}
        <Stack.Screen
          name="note/[id]"
          options={{
            headerShown: false,
            title: "Detail Catatan",
          }}
        />

        {/* Halaman TodoList lama (kalo masih dipake) */}
        {/* <Stack.Screen
          name="TodoList"
          options={{
            headerShown: false,
          }}
        /> */}

        {/* Tabs dan modal lainnya */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal"
          options={{
            presentation: "modal",
            title: "Modal",
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
