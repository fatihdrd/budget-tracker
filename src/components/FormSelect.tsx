import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { Menu, Button, HelperText, useTheme } from "react-native-paper";
import { Controller, Control, FieldValues, Path } from "react-hook-form";

interface SelectOption {
  label: string;
  value: string;
}

interface FormSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  options: SelectOption[];
}

export function FormSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
}: FormSelectProps<T>) {
  const [visible, setVisible] = useState(false);
  const theme = useTheme();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value }, fieldState: { error } }) => {
        const selectedLabel =
          options.find((o) => o.value === value)?.label ?? label;

        return (
          <View style={styles.container}>
            <Menu
              visible={visible}
              onDismiss={() => setVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setVisible(true)}
                  style={[
                    styles.button,
                    error ? { borderColor: theme.colors.error } : {},
                  ]}
                  contentStyle={styles.buttonContent}
                  textColor={
                    value ? theme.colors.onSurface : theme.colors.onSurfaceVariant
                  }
                  icon="chevron-down"
                >
                  {selectedLabel}
                </Button>
              }
            >
              {options.map((option) => (
                <Menu.Item
                  key={option.value}
                  onPress={() => {
                    onChange(option.value);
                    setVisible(false);
                  }}
                  title={option.label}
                />
              ))}
            </Menu>
            {error && (
              <HelperText type="error" visible={!!error}>
                {error.message}
              </HelperText>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  button: {
    justifyContent: "flex-start",
    borderRadius: 4,
  },
  buttonContent: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
  },
});
