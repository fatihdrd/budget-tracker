import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Text } from "react-native-paper";
import { View, StyleSheet } from "react-native";
import { router } from "expo-router";
import dayjs from "dayjs";

import { AppScreen, FormTextInput, FormSelect, PrimaryButton, DatePickerField } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  getCardAvailableLimit,
  getCardStatementTotalByMonth,
} from "../../src/services/financeCalculator";

const schema = z.object({
  cardId: z.string().min(1, "Kart seçilmeli"),
  amount: z
    .string()
    .refine(
      (v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
      "Geçerli bir tutar girin"
    ),
  paymentDate: z.string().min(1, "Tarih zorunlu"),
  note: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function PayCardDebtScreen() {
  const creditCards = useAppStore((s) => s.creditCards);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const expenses = useAppStore((s) => s.expenses);
  const cardPayments = useAppStore((s) => s.cardPayments);
  const openingDebts = useAppStore((s) => s.openingDebts);
  const cardStatementDayOverrides = useAppStore((s) => s.cardStatementDayOverrides);
  const addCardPayment = useAppStore((s) => s.addCardPayment);

  const { control, handleSubmit, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentDate: dayjs().format("YYYY-MM-DD"),
    },
  });

  const selectedCardId = watch("cardId");
  const selectedCard = creditCards.find((c) => c.id === selectedCardId);

  const currentMonth = dayjs().format("YYYY-MM");
  const statementDebt = selectedCard
    ? getCardStatementTotalByMonth(
        installmentPurchases,
        expenses,
        selectedCard,
        currentMonth,
        cardPayments,
        openingDebts
      )
    : 0;
  const availableLimit = selectedCard
    ? getCardAvailableLimit(
        selectedCard,
        installmentPurchases,
        expenses,
        cardPayments,
        openingDebts,
        cardStatementDayOverrides
      )
    : 0;

  const cardOptions = creditCards.map((c) => ({ label: c.name, value: c.id }));

  const onSubmit = async (data: FormData) => {
    await addCardPayment({
      cardId: data.cardId,
      amount: parseFloat(data.amount),
      paymentDate: data.paymentDate,
      note: data.note,
    });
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

      {selectedCard && (
        <View style={styles.infoBox}>
          <Text style={styles.infoRow}>
            Dönem Borcu:{" "}
            <Text style={styles.infoValue}>
              {new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(statementDebt)} ₺
            </Text>
          </Text>
          <Text style={styles.infoRow}>
            Kalan Limit:{" "}
            <Text style={styles.infoValue}>
              {new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(availableLimit)} ₺
            </Text>
          </Text>
        </View>
      )}

      <FormTextInput
        control={control}
        name="amount"
        label="Ödeme Tutarı (₺)"
        keyboardType="decimal-pad"
      />
      <DatePickerField control={control} name="paymentDate" label="Ödeme Tarihi" />
      <FormTextInput
        control={control}
        name="note"
        label="Not (isteğe bağlı)"
      />

      <PrimaryButton label="Ödemeyi Kaydet" onPress={handleSubmit(onSubmit)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  infoBox: {
    marginVertical: 10,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#22223A",
    gap: 6,
  },
  infoRow: { fontSize: 13, color: "#AAA" },
  infoValue: { fontWeight: "700", color: "#FFF" },
});
