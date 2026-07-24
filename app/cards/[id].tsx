import React from "react";
import { View, StyleSheet, Alert } from "react-native";
import { Text, useTheme, Button, Divider } from "react-native-paper";
import { useLocalSearchParams, router } from "expo-router";
import { AppScreen, AppCard, MoneyText } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  getCardStatementTotalByMonth,
  getCardAvailableLimit,
  getInstallmentCurrentIndex,
} from "../../src/services/financeCalculator";
import dayjs from "dayjs";

export default function CardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const creditCards = useAppStore((s) => s.creditCards);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const expenses = useAppStore((s) => s.expenses);
  const cardPayments = useAppStore((s) => s.cardPayments);
  const openingDebts = useAppStore((s) => s.openingDebts);
  const cardStatementDayOverrides = useAppStore((s) => s.cardStatementDayOverrides);
  const removeCreditCard = useAppStore((s) => s.removeCreditCard);

  const card = creditCards.find((c) => c.id === id);
  const currentMonth = dayjs().format("YYYY-MM");
  const nextMonth = dayjs().add(1, "month").format("YYYY-MM");

  if (!card) {
    return (
      <AppScreen>
        <Text>Kart bulunamadı.</Text>
      </AppScreen>
    );
  }

  const thisMonthTotal = getCardStatementTotalByMonth(
    installmentPurchases,
    expenses,
    card,
    currentMonth,
    cardPayments,
    openingDebts
  );
  const nextMonthTotal = getCardStatementTotalByMonth(
    installmentPurchases,
    expenses,
    card,
    nextMonth,
    cardPayments,
    openingDebts
  );

  const activeInstallments = installmentPurchases.filter(
    (i) => i.cardId === card.id && i.remainingInstallmentCount > 0
  );

  const handleDelete = () => {
    Alert.alert(
      "Kartı Sil",
      `"${card.name}" kartını silmek istediğinize emin misiniz?`,
      [
        { text: "İptal", style: "cancel" },
        {
          text: "Sil",
          style: "destructive",
          onPress: async () => {
            await removeCreditCard(card.id);
            router.back();
          },
        },
      ]
    );
  };

  return (
    <AppScreen>
      <AppCard>
        <Text style={[styles.cardName, { color: theme.colors.primary }]}>
          💳 {card.name}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.onSurfaceVariant }]}>
          Hesap Kesim: {card.statementDay}. gün | Son Ödeme: {card.dueDay}. gün
        </Text>

        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>Kart Limiti</Text>
          <MoneyText amount={card.limit} size="medium" />
        </View>
        <View style={styles.row}>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>Kalan Limit</Text>
          <MoneyText
            amount={getCardAvailableLimit(card, installmentPurchases, expenses, cardPayments, openingDebts, cardStatementDayOverrides)}
            size="medium"
            color={getCardAvailableLimit(card, installmentPurchases, expenses, cardPayments, openingDebts, cardStatementDayOverrides) < 0 ? theme.colors.error : "#4CAF50"}
          />
        </View>
        <View style={styles.row}>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>Bu Ekstre ({currentMonth})</Text>
          <MoneyText amount={thisMonthTotal} size="medium" color={theme.colors.error} />
        </View>
        <View style={styles.row}>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>Sonraki Ekstre ({nextMonth})</Text>
          <MoneyText amount={nextMonthTotal} size="medium" />
        </View>
      </AppCard>

      {activeInstallments.length > 0 && (
        <AppCard>
          <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
            Devam Eden Taksitler
          </Text>
          {activeInstallments.map((inst) => {
            const currentIdx = getInstallmentCurrentIndex(inst);
            const total = inst.installmentCount ?? inst.remainingInstallmentCount;
            const remainingDebt = inst.monthlyAmount * inst.remainingInstallmentCount;
            return (
              <View key={inst.id}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.colors.onSurface, fontWeight: "700", fontSize: 15 }}>
                      {inst.note ?? inst.category}
                    </Text>
                    {inst.note ? (
                      <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>
                        {inst.category}
                      </Text>
                    ) : null}
                    {inst.purchaseDate ? (
                      <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>
                        Alış: {dayjs(inst.purchaseDate).format("DD MMM YYYY")}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <MoneyText amount={inst.monthlyAmount} size="small" color={theme.colors.error} />
                    <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: 2 }}>
                      {currentIdx}/{total}. taksit
                    </Text>
                  </View>
                </View>
                <View style={[styles.instDetails, { backgroundColor: theme.colors.elevation.level1 }]}>
                  <View style={styles.instDetailRow}>
                    <Text style={[styles.instDetailLabel, { color: theme.colors.onSurfaceVariant }]}>Toplam Tutar</Text>
                    {inst.totalAmount ? (
                      <MoneyText amount={inst.totalAmount} size="small" />
                    ) : <Text style={{ color: theme.colors.onSurface }}>—</Text>}
                  </View>
                  <View style={styles.instDetailRow}>
                    <Text style={[styles.instDetailLabel, { color: theme.colors.onSurfaceVariant }]}>Aylık Taksit</Text>
                    <MoneyText amount={inst.monthlyAmount} size="small" />
                  </View>
                  <View style={styles.instDetailRow}>
                    <Text style={[styles.instDetailLabel, { color: theme.colors.onSurfaceVariant }]}>Kalan Taksit</Text>
                    <Text style={{ color: theme.colors.onSurface, fontWeight: "700" }}>
                      {inst.remainingInstallmentCount} / {total}
                    </Text>
                  </View>
                  <View style={styles.instDetailRow}>
                    <Text style={[styles.instDetailLabel, { color: theme.colors.onSurfaceVariant }]}>Kalan Borç</Text>
                    <MoneyText amount={remainingDebt} size="small" color={theme.colors.error} />
                  </View>
                </View>
                <Divider style={{ marginVertical: 8 }} />
              </View>
            );
          })}
        </AppCard>
      )}

      <Button
        mode="outlined"
        onPress={handleDelete}
        textColor={theme.colors.error}
        style={styles.deleteBtn}
        icon="delete"
      >
        Kartı Sil
      </Button>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cardName: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  meta: {
    fontSize: 13,
    marginBottom: 8,
  },
  divider: {
    marginVertical: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 10,
  },
  deleteBtn: {
    marginTop: 16,
    borderColor: "#EF5350",
  },
  instDetails: {
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
    gap: 6,
  },
  instDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  instDetailLabel: {
    fontSize: 12,
  },
});
