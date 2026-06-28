import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router } from "expo-router";
import dayjs from "dayjs";
import { AppScreen, FormTextInput, FormSelect, PrimaryButton, DatePickerField } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import { CATEGORIES } from "../../src/constants";
import { getStatementMonthForDate } from "../../src/services/financeCalculator";

const schema = z.object({
  cardId: z.string().min(1, "Kart seçilmeli"),
  totalAmount: z.string().optional(),
  installmentCount: z.string().refine(
    (v) => !isNaN(parseInt(v)) && parseInt(v) >= 2,
    "En az 2 taksit"
  ),
  category: z.string().min(1, "Kategori zorunlu"),
  note: z.string().optional(),
  purchaseDate: z.string().min(1, "Alışveriş tarihi zorunlu"),
});

type FormData = z.infer<typeof schema>;

export default function AddInstallmentScreen() {
  const addInstallmentPurchase = useAppStore((s) => s.addInstallmentPurchase);
  const creditCards = useAppStore((s) => s.creditCards);

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      purchaseDate: dayjs().format("YYYY-MM-DD"),
    },
  });

  const cardOptions = creditCards.map((c) => ({ label: c.name, value: c.id }));
  const categoryOptions = CATEGORIES.map((c) => ({ label: c, value: c }));

  const onSubmit = async (data: FormData) => {
    const count = parseInt(data.installmentCount);
    const total = data.totalAmount ? parseFloat(data.totalAmount) : undefined;
    const monthly = total ? total / count : 0;

    const card = creditCards.find((c) => c.id === data.cardId);
    const firstStatementMonth = card
      ? getStatementMonthForDate(data.purchaseDate, card)
      : dayjs(data.purchaseDate).format("YYYY-MM");

    await addInstallmentPurchase({
      cardId: data.cardId,
      totalAmount: total,
      monthlyAmount: monthly,
      installmentCount: count,
      remainingInstallmentCount: count,
      paidInstallmentCount: 0,
      category: data.category,
      note: data.note,
      purchaseDate: data.purchaseDate,
      firstStatementMonth,
      firstStatementMode: "current_statement",
    });

    router.back();
  };

  return (
    <AppScreen>
      <FormSelect control={control} name="cardId" label="Kart Seç" options={cardOptions} />
      <FormTextInput
        control={control}
        name="totalAmount"
        label="Toplam Tutar (₺) - isteğe bağlı"
        keyboardType="decimal-pad"
      />
      <FormTextInput
        control={control}
        name="installmentCount"
        label="Taksit Sayısı"
        keyboardType="numeric"
      />
      <FormSelect control={control} name="category" label="Kategori" options={categoryOptions} />
      <FormTextInput control={control} name="note" label="Açıklama (isteğe bağlı)" />
      <DatePickerField control={control} name="purchaseDate" label="Alışveriş Tarihi" />
      <PrimaryButton label="Taksiti Kaydet" onPress={handleSubmit(onSubmit)} />
    </AppScreen>
  );
}
