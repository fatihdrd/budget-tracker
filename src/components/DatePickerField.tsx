import React, { useState } from "react";
import {
  Platform,
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { Text, Button, HelperText, useTheme } from "react-native-paper";
import { Controller, Control, FieldValues, Path } from "react-hook-form";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import dayjs from "dayjs";
import "dayjs/locale/tr";

dayjs.locale("tr");

// ─── Base component (works with plain state too) ──────────────────────────────

interface DatePickerInputProps {
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  label: string;
  error?: string;
  style?: ViewStyle;
}

export function DatePickerInput({
  value,
  onChange,
  label,
  error,
  style,
}: DatePickerInputProps) {
  const theme = useTheme();
  const [showPicker, setShowPicker] = useState(false);

  const date = value ? dayjs(value).toDate() : new Date();
  const displayValue = value ? dayjs(value).format("DD MMMM YYYY") : "";

  const handleChange = (_: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") setShowPicker(false);
    if (selected) onChange(dayjs(selected).format("YYYY-MM-DD"));
  };

  return (
    <View style={[S.container, style]}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setShowPicker(true)}
        style={[
          S.field,
          {
            borderColor: error ? theme.colors.error : theme.colors.outline,
            backgroundColor: theme.colors.elevation.level1,
          },
        ]}
      >
        <View style={S.fieldInner}>
          <Text style={[S.fieldLabel, { color: theme.colors.onSurfaceVariant }]}>
            {label}
          </Text>
          <Text
            style={[
              S.fieldValue,
              {
                color: displayValue
                  ? theme.colors.onSurface
                  : theme.colors.onSurfaceVariant,
              },
            ]}
          >
            {displayValue || "Tarih seçin..."}
          </Text>
        </View>
        <Text style={[S.calIcon, { color: theme.colors.primary }]}>📅</Text>
      </TouchableOpacity>

      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}

      {/* Android: picker renders as dialog when shown */}
      {Platform.OS === "android" && showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={handleChange}
        />
      )}

      {/* iOS: bottom sheet modal */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPicker(false)}
        >
          <View style={S.overlay}>
            <View
              style={[S.sheet, { backgroundColor: theme.colors.elevation.level3 }]}
            >
              <View style={S.sheetHeader}>
                <Text style={[S.sheetTitle, { color: theme.colors.onSurface }]}>
                  {label}
                </Text>
                <Button onPress={() => setShowPicker(false)}>Kapat</Button>
              </View>
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                onChange={handleChange}
                locale="tr-TR"
                style={{ height: 180 }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

// ─── React-Hook-Form wrapper ──────────────────────────────────────────────────

interface DatePickerFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  style?: ViewStyle;
}

export function DatePickerField<T extends FieldValues>({
  control,
  name,
  label,
  style,
}: DatePickerFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <DatePickerInput
          value={value ?? ""}
          onChange={onChange}
          label={label}
          error={error?.message}
          style={style}
        />
      )}
    />
  );
}

const S = StyleSheet.create({
  container: { marginBottom: 8 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 56,
  },
  fieldInner: { flex: 1 },
  fieldLabel: { fontSize: 12, marginBottom: 2 },
  fieldValue: { fontSize: 16 },
  calIcon: { fontSize: 18, marginLeft: 8 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  sheetTitle: { fontSize: 15, fontWeight: "700" },
});
