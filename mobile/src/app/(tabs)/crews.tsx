import { View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDiscover, useHome } from "@/api/hooks";
import { useAuth } from "@/lib/auth";
import { askToSignIn } from "@/lib/intent";
import { CrewRow } from "@/components/CrewTile";
import { Users } from "@/components/icons";
import { Body, Button, Disp, EmptyState, Loading, Page, SectionTitle } from "@/components/ui";
import { useTheme } from "@/theme";

/** Every crew you're in, in one place, then the public crews near you to join. */
export default function CrewsScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const home = useHome(signedIn);
  const near = useDiscover({});
  const mine = signedIn ? (home.data?.crews ?? []) : [];
  const mineIds = new Set(mine.map((x) => x.id));
  const nearby = (near.data?.crews ?? []).filter((x) => !mineIds.has(x.id));
  const refreshing = home.isRefetching || near.isRefetching;

  return (
    <Page
      refreshing={refreshing}
      onRefresh={() => {
        if (signedIn) void home.refetch();
        void near.refetch();
      }}
      padTop={insets.top + 12}
      style={{ paddingHorizontal: 16, gap: 22 }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Disp size={36}>Crews</Disp>
        <Button title="Start a crew" size="sm" onPress={() => (signedIn ? router.push("/host?type=crew") : askToSignIn())} />
      </View>

      <View>
        <SectionTitle>Your crews</SectionTitle>
        {!signedIn ? (
          <EmptyState icon={<Users size={20} color={c.muted} />} title="Sign in to see your crews" action={<Button title="Sign in" onPress={() => askToSignIn()} />}>
            Crews are standing weekly games with the same group. Sign in to join one or start your own.
          </EmptyState>
        ) : home.isLoading ? (
          <Loading variant="cards" />
        ) : mine.length ? (
          <View style={{ gap: 12 }}>
            {mine.map((crew) => (
              <CrewRow key={crew.id} crew={crew} />
            ))}
          </View>
        ) : (
          <Body size={14.5} color={c.muted}>
            You're not in a crew yet. Join one near you, or start your own and invite your group with a link.
          </Body>
        )}
      </View>

      {(near.isLoading || nearby.length > 0) && (
        <View>
          <SectionTitle>{near.data ? `Near ${near.data.place.label}` : "Near you"}</SectionTitle>
          {near.isLoading ? (
            <Loading variant="cards" />
          ) : (
            <View style={{ gap: 12 }}>
              {nearby.map((crew) => (
                <CrewRow key={crew.id} crew={crew} />
              ))}
            </View>
          )}
        </View>
      )}
    </Page>
  );
}
