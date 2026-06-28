import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { Text, SegmentedButtons, useTheme } from "react-native-paper";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router, useLocalSearchParams } from "expo-router";
import dayjs from "dayjs";
import { AppScreen, FormTextInput, FormSelect, PrimaryButton, DatePickerField } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import { CATEGORIES } from "../../src/constants";
import { getStatementMonthForDate } from "../../src/services/financeCalculator";
import type { PaymentType } from "../../src/types";

const schema = z.object({
  amount: z.string().min(1, "Tutar zorunlu").refine(
    (v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0,
    "Geçerli bir tutar girin"
  ),
  category: z.string().min(1, "Kategori zorunlu"),
  note: z.string().optional(),
  date: z.string().min(1, "Tarih zorunlu"),
  cardId: z.string().optional(),
  installmentCount: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function AddExpenseScreen() {
  const { date: initialDate } = useLocalSearchParams<{ date?: string }>();
  const addExpense = useAppStore((s) => s.addExpense);
  const addInstallmentPurchase = useAppStore((s) => s.addInstallmentPurchase);
  const creditCards = useAppStore((s) => s.creditCards);

  const theme = useTheme();
  const defaultPaymentType: PaymentType = creditCards.length > 0 ? "credit_card" : "cash";
  const defaultCardId = creditCards.length === 1 ? creditCards[0].id : undefined;

  const [paymentType, setPaymentType] = useState<PaymentType>(defaultPaymentType);

  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: initialDate ?? dayjs().format("YYYY-MM-DD"),
      cardId: defaultCardId,
    },
  });

  const cardOptions = creditCards.map((c) => ({ label: c.name, value: c.id }));
  const categoryOptions = CATEGORIES.map((c) => ({ label: c, value: c }));

  const onSubmit = async (data: FormData) => {
    const amount = parseFloat(data.amount);
    const installments = parseInt(data.installmentCount ?? "1");

    if (
      paymentType === "credit_card" &&
      data.cardId &&
      installments > 1
    ) {
      const card = creditCards.find((c) => c.id === data.cardId);
      const firstStatementMonth = card
        ? getStatementMonthForDate(data.date, card)
        : dayjs(data.date).format("YYYY-MM");

      await addInstallmentPurchase({
        cardId: data.cardId!,
        totalAmount: amount,
        monthlyAmount: amount / installments,
        installmentCount: installments,
        remainingInstallmentCount: installments,
        paidInstallmentCount: 0,
        category: data.category,
        note: data.note,
        purchaseDate: data.date,
        firstStatementMonth,
        firstStatementMode: "auto_by_statement_day",
      });
    } else {
      await addExpense({
        amount,
        category: data.category,
        note: data.note,
        date: data.date,
        paymentType,
        cardId: paymentType === "credit_card" ? data.cardId : undefined,
      });
    }

    router.back();
  };

  return (
    <AppScreen>
      {/* Payment type */}
      <Text style={styles.sectionLabel}>Ödeme Tipi</Text>
      <SegmentedButtons
        value={paymentType}
        onValueChange={(v) => setPaymentType(v as PaymentType)}
        buttons={[
          { value: "cash", label: "Nakit" },
          { value: "credit_card", label: "Kredi Kartı" },
        ]}
        style={styles.segment}
      />

      {/* Amount & date */}
      <View style={styles.row}>
        <View style={styles.flex}>
          <FormTextInput
            control={control}
            name="amount"
            label="Tutar (₺)"
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.flex}>
          <DatePickerField control={control} name="date" label="Tarih" />
        </View>
      </View>

      {/* Category */}
      <View style={styles.field}>
        <FormSelect
          control={control}
          name="category"
          label="Kategori"
          options={categoryOptions}
        />
      </View>

      {/* Note */}
      <View style={styles.field}>
        <FormTextInput
          control={control}
          name="note"
          label="Açıklama (isteğe bağlı)"
        />
      </View>

      {/* Credit card fields */}
      {paymentType === "credit_card" && (
        <View style={styles.cardSection}>
          <Text style={styles.sectionLabel}>Kart Bilgileri</Text>
          {creditCards.length === 0 ? (
            <Text style={[styles.noCardMsg, { color: theme.colors.error }]}>
              ⚠️ Henüz kart eklenmedi. “Kartlar” sekmesinden kart ekleyin.
            </Text>
          ) : (
            <>
              {creditCards.length > 1 && (
                <View style={styles.field}>
                  <FormSelect
                    control={control}
                    name="cardId"
                    label="Kart Seç"
                    options={cardOptions}
                  />
                </View>
              )}
              {creditCards.length === 1 && (
                <View style={[styles.singleCardInfo, { backgroundColor: theme.colors.elevation.level2 }]}>
                  <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>Kart</Text>
                  <Text style={{ color: theme.colors.onSurface, fontSize: 14, fontWeight: "600" }}>
                    💳 {creditCards[0].name}
                  </Text>
                </View>
              )}
              <FormTextInput
                control={control}
                name="installmentCount"
                label="Taksit Sayısı (1 = peşin)"
                keyboardType="numeric"
              />
            </>
          )}
        </View>
      )}

      <View style={styles.btnWrapper}>
        <PrimaryButton label="Harcamayı Kaydet" onPress={handleSubmit(onSubmit)} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    opacity: 0.6,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  segment: { marginBottom: 20 },
  row: { flexDirection: "row", gap: 10, marginBottom: 4 },
  flex: { flex: 1 },
  field: { marginBottom: 4 },
  cardSection: {
    marginTop: 12,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  btnWrapper: { marginTop: 20 },
  noCardMsg: { fontSize: 13, lineHeight: 20, marginBottom: 8 },
  singleCardInfo: { borderRadius: 8, padding: 10, marginBottom: 8 },
});
