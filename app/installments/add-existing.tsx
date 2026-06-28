import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router } from "expo-router";
import dayjs from "dayjs";
import { AppScreen, FormTextInput, FormSelect, PrimaryButton } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import { CATEGORIES } from "../../src/constants";

const isPositiveNumber = (v: string) => !isNaN(parseFloat(v)) && parseFloat(v) > 0;
const isPositiveInt = (v: string) => !isNaN(parseInt(v)) && parseInt(v) >= 1;

const schema = z.object({
  cardId: z.string().min(1, "Kart seçilmeli"),
  note: z.string().optional(),
  category: z.string().min(1, "Kategori zorunlu"),
  monthlyAmount: z.string().refine(isPositiveNumber, "Geçerli tutar girin"),
  totalInstallmentCount: z.string().refine(isPositiveInt, "Toplam taksit sayısı zorunlu"),
  currentInstallmentNumber: z.string().refine(isPositiveInt, "Mevcut taksit numarası zorunlu"),
  nextStatementMonth: z.string().min(7, "Bir sonraki ekstre ayını girin (YYYY-MM)"),
  totalOriginalAmount: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AddExistingInstallmentScreen() {
  const addInstallmentPurchase = useAppStore((s) => s.addInstallmentPurchase);
  const creditCards = useAppStore((s) => s.creditCards);

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      nextStatementMonth: dayjs().add(1, "month").format("YYYY-MM"),
    },
  });

  const cardOptions = creditCards.map((c) => ({ label: c.name, value: c.id }));
  const categoryOptions = CATEGORIES.map((c) => ({ label: c, value: c }));

  const onSubmit = async (data: FormData) => {
    const monthly = parseFloat(data.monthlyAmount);
    const total = parseInt(data.totalInstallmentCount);
    const current = parseInt(data.currentInstallmentNumber);
    const paidCount = current - 1;
    const remainingCount = total - paidCount;

    const firstStatementMonth = dayjs(data.nextStatementMonth + "-01")
      .subtract(paidCount, "month")
      .format("YYYY-MM");

    const totalOriginalAmount = data.totalOriginalAmount
      ? parseFloat(data.totalOriginalAmount)
      : undefined;

    await addInstallmentPurchase({
      cardId: data.cardId,
      monthlyAmount: monthly,
      totalAmount: totalOriginalAmount,
      installmentCount: total,
      remainingInstallmentCount: remainingCount,
      paidInstallmentCount: paidCount,
      category: data.category,
      note: data.note,
      firstStatementMonth,
      firstStatementMode: "existing",
    });
    router.back();
  };

  return (
    <AppScreen>
      <FormSelect control={control} name="cardId" label="Kart Seç" options={cardOptions} />
      <FormTextInput control={control} name="note" label="Açıklama (isteğe bağlı)" />
      <FormSelect control={control} name="category" label="Kategori" options={categoryOptions} />
      <FormTextInput
        control={control}
        name="monthlyAmount"
        label="Aylık Taksit Tutarı (₺)"
        keyboardType="decimal-pad"
      />
      <FormTextInput
        control={control}
        name="totalInstallmentCount"
        label="Toplam Taksit Sayısı (ör: 12)"
        keyboardType="numeric"
      />
      <FormTextInput
        control={control}
        name="currentInstallmentNumber"
        label="Şu anki Taksit No (ör: 5 → 5/12)"
        keyboardType="numeric"
      />
      <FormTextInput
        control={control}
        name="nextStatementMonth"
        label="Bir Sonraki Ekstre Ayı (YYYY-MM)"
      />
      <FormTextInput
        control={control}
        name="totalOriginalAmount"
        label="Toplam Alışveriş Tutarı ₺ (isteğe bağlı)"
        keyboardType="decimal-pad"
      />
      <PrimaryButton label="Taksiti Kaydet" onPress={handleSubmit(onSubmit)} />
    </AppScreen>
  );
}
