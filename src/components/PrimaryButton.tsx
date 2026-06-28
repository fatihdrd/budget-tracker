import React from "react";
import { StyleSheet } from "react-native";
import { Button } from "react-native-paper";

interface PrimaryButtonProps {
  onPress: () => void;
  label: string;
  loading?: boolean;
  disabled?: boolean;
  mode?: "contained" | "outlined" | "text";
  icon?: string;
  style?: object;
}

export function PrimaryButton({
  onPress,
  label,
  loading,
  disabled,
  mode = "contained",
  icon,
  style,
}: PrimaryButtonProps) {
  return (
    <Button
      mode={mode}
      onPress={onPress}
      loading={loading}
      disabled={disabled || loading}
      icon={icon}
      style={[styles.button, style]}
      contentStyle={styles.content}
    >
      {label}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 10,
    marginTop: 8,
  },
  content: {
    paddingVertical: 4,
  },
});
