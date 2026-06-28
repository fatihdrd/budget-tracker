import React from "react";
import { View, StyleSheet } from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router } from "expo-router";
import dayjs from "dayjs";
import { AppScreen, FormTextInput, PrimaryButton, DatePickerField } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";

const schema = z.object({
  name: z.string().min(1, "Borç adı zorunlu"),
  totalDebt: z.string().optional(),
  monthlyPayment: z.string().refine(
    (v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    "Geçerli aylık ödeme girin"
  ),
  remainingMonthCount: z.string().refine(
    (v) => !isNaN(parseInt(v)) && parseInt(v) >= 1,
    "En az 1 ay"
  ),
  firstPaymentDate: z.string().min(1, "İlk ödeme tarihi zorunlu"),
  note: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AddDebtScreen() {
  const addDebt = useAppStore((s) => s.addDebt);

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstPaymentDate: dayjs().format("YYYY-MM-DD"),
    },
  });

  const onSubmit = async (data: FormData) => {
    const months = parseInt(data.remainingMonthCount);
    await addDebt({
      name: data.name,
      totalDebt: data.totalDebt ? parseFloat(data.totalDebt) : undefined,
      monthlyPayment: parseFloat(data.monthlyPayment),
      remainingMonthCount: months,
      originalMonthCount: months,
      firstPaymentDate: data.firstPaymentDate,
      note: data.note,
    });
    router.back();
  };

  return (
    <AppScreen>
      <View style={S.field}>
        <FormTextInput control={control} name="name" label="Borç / Kredi Adı" />
      </View>
      <View style={S.row}>
        <View style={S.flex}>
          <FormTextInput
            control={control}
            name="totalDebt"
            label="Toplam Borç (₺)"
            keyboardType="decimal-pad"
          />
        </View>
        <View style={S.flex}>
          <FormTextInput
            control={control}
            name="monthlyPayment"
            label="Aylık Ödeme (₺)"
            keyboardType="decimal-pad"
          />
        </View>
      </View>
      <View style={S.field}>
        <FormTextInput
          control={control}
          name="remainingMonthCount"
          label="Kalan Ay Sayısı"
          keyboardType="numeric"
        />
      </View>
      <View style={S.field}>
        <DatePickerField control={control} name="firstPaymentDate" label="İlk Ödeme Tarihi" />
      </View>
      <View style={S.field}>
        <FormTextInput
          control={control}
          name="note"
          label="Açıklama (isteğe bağlı)"
          multiline
          numberOfLines={3}
        />
      </View>
      <View style={S.btnWrapper}>
        <PrimaryButton label="Borcu Kaydet" onPress={handleSubmit(onSubmit)} />
      </View>
    </AppScreen>
  );
}

const S = StyleSheet.create({
  field: { marginBottom: 4 },
  row: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
  btnWrapper: { marginTop: 20 },
});
