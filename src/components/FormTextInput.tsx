import React from "react";
import { View, StyleSheet } from "react-native";
import { TextInput, HelperText } from "react-native-paper";
import { Controller, Control, FieldValues, Path } from "react-hook-form";

interface FormTextInputProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad" | "email-address";
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  right?: React.ReactNode;
}

export function FormTextInput<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  keyboardType = "default",
  secureTextEntry,
  multiline,
  numberOfLines,
  right,
}: FormTextInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View style={styles.container}>
          <TextInput
            label={label}
            placeholder={placeholder}
            value={value?.toString() ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType={keyboardType}
            secureTextEntry={secureTextEntry}
            multiline={multiline}
            numberOfLines={numberOfLines}
            error={!!error}
            mode="outlined"
            right={right}
          />
          {error && (
            <HelperText type="error" visible={!!error}>
              {error.message}
            </HelperText>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
});
