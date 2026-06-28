import React from "react";
import { Text, TextStyle } from "react-native";
import { useTheme } from "react-native-paper";

interface MoneyTextProps {
  amount: number;
  style?: TextStyle;
  size?: "small" | "medium" | "large" | "xlarge";
  color?: string;
  prefix?: string;
}

const sizeMap = {
  small: 12,
  medium: 16,
  large: 20,
  xlarge: 28,
};

export function MoneyText({
  amount,
  style,
  size = "medium",
  color,
  prefix,
}: MoneyTextProps) {
  const theme = useTheme();
  const formatted = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  const textColor =
    color ??
    (amount < 0 ? theme.colors.error : theme.colors.onSurface);

  return (
    <Text
      style={[
        {
          fontSize: sizeMap[size],
          fontWeight: "700",
          color: textColor,
        },
        style,
      ]}
    >
      {prefix}{formatted} ₺
    </Text>
  );
}
