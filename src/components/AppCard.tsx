import React from "react";
import { StyleSheet } from "react-native";
import { Card, useTheme } from "react-native-paper";

interface AppCardProps {
  children: React.ReactNode;
  style?: object;
  onPress?: () => void;
}

export function AppCard({ children, style, onPress }: AppCardProps) {
  const theme = useTheme();

  return (
    <Card
      style={[
        styles.card,
        { backgroundColor: theme.colors.elevation.level2 },
        style,
      ]}
      onPress={onPress}
    >
      <Card.Content>{children}</Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 12,
  },
});
