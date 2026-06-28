import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router, useLocalSearchParams } from "expo-router";
import dayjs from "dayjs";
import { AppScreen, FormTextInput, FormSelect, PrimaryButton } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";

const schema = z.object({
  cardId: z.string().min(1, "Kart seçilmeli"),
  statementMonth: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Geçerli ay girin (YYYY-MM)"),
  amount: z
    .string()
    .refine(
      (v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
      "Geçerli tutar girin"
    ),
  note: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AddOpeningDebtScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const creditCards = useAppStore((s) => s.creditCards);
  const openingDebts = useAppStore((s) => s.openingDebts);
  const addOpeningDebt = useAppStore((s) => s.addOpeningDebt);
  const updateOpeningDebt = useAppStore((s) => s.updateOpeningDebt);

  const existing = id ? openingDebts.find((d) => d.id === id) : undefined;
  const isEdit = !!existing;

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      cardId: existing?.cardId ?? "",
      statementMonth: existing?.statementMonth ?? dayjs().format("YYYY-MM"),
      amount: existing ? String(existing.amount) : "",
      note: existing?.note ?? "",
    },
  });

  const cardOptions = creditCards.map((c) => ({ label: c.name, value: c.id }));

  const onSubmit = async (data: FormData) => {
    const payload = {
      cardId: data.cardId,
      statementMonth: data.statementMonth,
      amount: parseFloat(data.amount),
      note: data.note || undefined,
    };
    if (isEdit && id) {
      await updateOpeningDebt(id, payload);
    } else {
      await addOpeningDebt(payload);
    }
    router.back();
  };

  return (
    <AppScreen>
      <FormSelect
        control={control}
        name="cardId"
        label="Kart Seç"
        options={cardOptions}
      />
      <FormTextInput
        control={control}
        name="statementMonth"
        label="Ekstre Ayı (YYYY-MM)"
      />
      <FormTextInput
        control={control}
        name="amount"
        label="Borç Tutarı (₺)"
        keyboardType="decimal-pad"
      />
      <FormTextInput
        control={control}
        name="note"
        label="Not (isteğe bağlı)"
      />
      <PrimaryButton
        label={isEdit ? "Değişiklikleri Kaydet" : "Borcu Kaydet"}
        onPress={handleSubmit(onSubmit)}
      />
    </AppScreen>
  );
}
