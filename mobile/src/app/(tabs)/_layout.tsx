import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useEffect, useRef } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Compass, Home, Plus, User, Users } from "@/components/icons";
import { fonts, useTheme } from "@/theme";

const ICONS = { index: Home, explore: Compass, crews: Users, host: Plus, me: User } as const;
const LABELS = { index: "Home", explore: "Explore", crews: "Crews", host: "Host", me: "You" } as const;

// Every tab is the same width, so the glass lens slides by whole steps.
const TAB_W = 64;
const GAP = 2;
const STEP = TAB_W + GAP;

/**
 * How much of tab i sits under the lens, 0 to 1, from the lens position. Drives the magnify and the lime that the
 * glass "catches" as it passes over each tab, so icons swell and light up mid-slide, not only when it lands.
 */
const under = (x: Animated.Value, i: number) =>
  x.interpolate({ inputRange: [(i - 1) * STEP, i * STEP, (i + 1) * STEP], outputRange: [0, 1, 0], extrapolate: "clamp" });

/**
 * The selected-tab lens: a pane of brighter glass over the bar that springs to the tab you pick, stretching a little
 * while it travels and settling back, like a drop of liquid. Native driver only (transform), so it stays smooth.
 */
function GlassLens({ index, x }: { index: number; x: Animated.Value }) {
  const stretch = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    Animated.parallel([
      Animated.spring(x, { toValue: index * STEP, useNativeDriver: true, damping: 18, stiffness: 190, mass: 0.9 }),
      Animated.sequence([
        Animated.timing(stretch, { toValue: 1.18, duration: 110, useNativeDriver: true }),
        Animated.spring(stretch, { toValue: 1, useNativeDriver: true, damping: 11, stiffness: 220 }),
      ]),
    ]).start();
  }, [index, x, stretch]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 6,
        left: 6,
        width: TAB_W,
        height: 52,
        borderRadius: 999,
        transform: [{ translateX: x }, { scaleX: stretch }],
        backgroundColor: "rgba(255,255,255,0.13)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
        // Light catches the top edge of the glass.
        borderTopColor: "rgba(255,255,255,0.42)",
        shadowColor: "#000",
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      }}
    />
  );
}

// Smoked glass: a dark tint over a blur of the page. iOS blurs with BlurView; the web preview with backdrop-filter.
const TINT = "rgba(6,22,14,0.5)";
const webGlass = (el: unknown) => {
  const s = (el as { style?: Record<string, string> } | null)?.style;
  if (s) s.backdropFilter = s.webkitBackdropFilter = "blur(7px) saturate(180%) brightness(0.6)";
};

/** The floating pitch-night pill from the website, with lime for the current tab. */
function PillBar({ state, navigation }: BottomTabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(state.index * STEP)).current;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(insets.bottom, 12), alignItems: "center" }}>
      <View style={{ borderRadius: 999, shadowColor: "#000", shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }}>
        <View
          ref={Platform.OS === "web" ? webGlass : undefined}
          style={{ flexDirection: "row", backgroundColor: Platform.OS === "android" ? c.nav : TINT, borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", borderRadius: 999, padding: 6, gap: GAP, overflow: "hidden" }}
        >
          {Platform.OS === "ios" && <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />}
          <GlassLens index={state.index} x={x} />
          {state.routes.map((route, i) => {
            const focused = state.index === i;
            const name = route.name as keyof typeof ICONS;
            const Icon = ICONS[name] ?? Home;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={LABELS[name]}
                onPress={() => {
                  void Haptics.selectionAsync().catch(() => undefined);
                  const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                  if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
                }}
                style={({ pressed }) => ({ height: 52, width: TAB_W, borderRadius: 999, alignItems: "center", justifyContent: "center", gap: 3, transform: [{ scale: pressed ? 0.94 : 1 }] })}
              >
                <Animated.View style={{ alignItems: "center", gap: 3, transform: [{ scale: under(x, i).interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
                  <Icon size={20} color="rgba(255,255,255,0.6)" strokeWidth={2} />
                  <Text numberOfLines={1} style={{ fontFamily: fonts.monoMedium, fontSize: 9.5, letterSpacing: 0.6, textTransform: "uppercase", color: "rgba(255,255,255,0.55)" }}>{LABELS[name]}</Text>
                  {/* The lime copy fades in under the glass, so the color travels with the lens. */}
                  <Animated.View style={[StyleSheet.absoluteFill, { alignItems: "center", gap: 3, opacity: under(x, i) }]}>
                    <Icon size={20} color={c.lime} strokeWidth={2.4} />
                    <Text numberOfLines={1} style={{ fontFamily: fonts.monoMedium, fontSize: 9.5, letterSpacing: 0.6, textTransform: "uppercase", color: c.lime }}>{LABELS[name]}</Text>
                  </Animated.View>
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <PillBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="crews" />
      <Tabs.Screen name="host" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
