import React from "react";
import { View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Text, useTheme, Divider } from "react-native-paper";
import { router } from "expo-router";
import { AppScreen, MoneyText } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  getCardStatementDebtRaw,
  getCardAvailableLimit,
  getStatementMonthForDate,
} from "../../src/services/financeCalculator";
import dayjs from "dayjs";
import "dayjs/locale/tr";

dayjs.locale("tr");

const ACTION_BUTTONS = [
  { label: "Yeni Kart Ekle", icon: "�", route: "/cards/add", bg: "#1E2A3A", fg: "#82B1FF" },
  { label: "Kart Borcu Öde", icon: "✅", route: "/cards/pay", bg: "#1E3A2F", fg: "#81C784" },
  { label: "Ekstre Borcu Ekle", icon: "📋", route: "/cards/add-opening-debt", bg: "#2A1E3A", fg: "#CE93D8" },
  { label: "Ekstre Günü Ayarla", icon: "📅", route: "/cards/statement-overrides", bg: "#2A2A1E", fg: "#FFD54F" },
];

export default function CardsScreen() {
  const theme = useTheme();
  const creditCards = useAppStore((s) => s.creditCards);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const expenses = useAppStore((s) => s.expenses);
  const cardPayments = useAppStore((s) => s.cardPayments);
  const openingDebts = useAppStore((s) => s.openingDebts);
  const cardStatementDayOverrides = useAppStore((s) => s.cardStatementDayOverrides);
  const removeOpeningDebt = useAppStore((s) => s.removeOpeningDebt);
  const removeCardPayment = useAppStore((s) => s.removeCardPayment);
  const today = dayjs().format("YYYY-MM-DD");

  const handleDeleteOpeningDebt = (id: string) => {
    Alert.alert("Ekstre Borcunu Sil", "Bu ekstre borcunu silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeOpeningDebt(id) },
    ]);
  };

  const handleDeleteCardPayment = (id: string) => {
    Alert.alert("Ödemeyi Geri Al", "Bu kart ödemesini silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeCardPayment(id) },
    ]);
  };

  const cardsWithStats = creditCards.map((card) => {
    const activeStatementMonth = getStatementMonthForDate(today, card, cardStatementDayOverrides);
    const statementTotal = getCardStatementDebtRaw(
      installmentPurchases,
      expenses,
      card,
      activeStatementMonth,
      openingDebts,
      cardStatementDayOverrides
    );
    const available = getCardAvailableLimit(
      card,
      installmentPurchases,
      expenses,
      cardPayments,
      openingDebts,
      cardStatementDayOverrides
    );
    const used = card.limit - available;
    const statementLabel = dayjs(activeStatementMonth + "-01").format("MMMM YYYY");
    return { card, statementTotal, available, used, activeStatementMonth, statementLabel };
  });

  return (
    <AppScreen>
      {/* Action Buttons */}
      <View style={styles.actionsGrid}>
        {ACTION_BUTTONS.map((btn) => (
          <TouchableOpacity
            key={btn.route}
            style={[styles.actionBtn, { backgroundColor: btn.bg }]}
            onPress={() => router.push(btn.route as any)}
          >
            <Text style={styles.actionIcon}>{btn.icon}</Text>
            <Text style={[styles.actionLabel, { color: btn.fg }]}>{btn.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Card List */}
      {creditCards.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
            Henüz kart eklenmedi.
          </Text>
        </View>
      ) : (
        cardsWithStats.map(({ card, statementTotal, available, used, statementLabel }) => {
          const cardPmts = cardPayments
            .filter((p) => p.cardId === card.id)
            .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
          return (
          <React.Fragment key={card.id}>
          <TouchableOpacity onPress={() => router.push(`/cards/${card.id}`)}>
            <View style={[styles.cardItem, { backgroundColor: theme.colors.elevation.level2 }]}>
              <View style={styles.cardHeader}>
                <Text style={[styles.cardName, { color: theme.colors.primary }]}>💳 {card.name}</Text>
                <View style={styles.cardDates}>
                  <Text style={[styles.cardDateText, { color: theme.colors.onSurfaceVariant }]}>
                    Kesim: {card.statementDay}. gün
                  </Text>
                  <Text style={[styles.cardDateText, { color: theme.colors.onSurfaceVariant }]}>
                    Son Ödeme: {card.dueDay}. gün
                  </Text>
                </View>
              </View>
              <Divider style={styles.divider} />
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Limit</Text>
                  <MoneyText amount={card.limit} size="small" />
                </View>
                <View style={[styles.statSep, { backgroundColor: theme.colors.outline }]} />
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Kalan Limit</Text>
                  <MoneyText amount={available} size="small" color={available < 0 ? theme.colors.error : "#4CAF50"} />
                </View>
              </View>
              <View style={[styles.statsRow, { marginTop: 10 }]}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Kullanılan</Text>
                  <MoneyText amount={used} size="small" color={used > 0 ? theme.colors.error : theme.colors.onSurface} />
                </View>
                <View style={[styles.statSep, { backgroundColor: theme.colors.outline }]} />
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>
                    Dönem Borcu ({statementLabel})
                  </Text>
                  <MoneyText amount={statementTotal} size="small" color={theme.colors.error} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
          {cardPmts.length > 0 && (
            <View style={[styles.pmtBlock, { backgroundColor: theme.colors.elevation.level1 }]}>
              <Text style={[styles.pmtHeader, { color: theme.colors.onSurfaceVariant }]}>
                Kart Ödemeleri
              </Text>
              {cardPmts.map((p) => (
                <View key={p.id} style={styles.pmtRow}>
                  <View style={styles.pmtInfo}>
                    <Text style={[styles.pmtDate, { color: theme.colors.onSurface }]}>
                      {dayjs(p.paymentDate).format("DD MMM YYYY")}
                    </Text>
                    {p.note ? (
                      <Text style={[styles.pmtNote, { color: theme.colors.onSurfaceVariant }]}>
                        {p.note}
                      </Text>
                    ) : null}
                  </View>
                  <MoneyText amount={p.amount} size="small" color={theme.colors.primary} />
                  <TouchableOpacity
                    style={styles.pmtDelete}
                    onPress={() => handleDeleteCardPayment(p.id)}
                  >
                    <Text style={{ color: theme.colors.error, fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
          </React.Fragment>
        );
        })
      )}

      {/* Opening Debts */}
      {openingDebts.length > 0 && (
        <>
          <Text style={[styles.sectionHeader, { color: theme.colors.onSurfaceVariant }]}>
            Ekstre Borçları
          </Text>
          {openingDebts.map((debt) => {
            const card = creditCards.find((c) => c.id === debt.cardId);
            return (
              <View
                key={debt.id}
                style={[styles.debtRow, { backgroundColor: theme.colors.elevation.level2 }]}
              >
                <View style={styles.debtInfo}>
                  <Text style={[styles.debtCard, { color: theme.colors.onSurface }]}>
                    💳 {card?.name ?? "?"} — {debt.statementMonth}
                  </Text>
                  {debt.note ? (
                    <Text style={[styles.debtNote, { color: theme.colors.onSurfaceVariant }]}>
                      {debt.note}
                    </Text>
                  ) : null}
                </View>
                <MoneyText amount={debt.amount} size="small" color={theme.colors.error} />
                <TouchableOpacity
                  style={styles.debtBtn}
                  onPress={() =>
                    router.push({
                      pathname: "/cards/add-opening-debt",
                      params: { id: debt.id },
                    } as any)
                  }
                >
                  <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: "700" }}>
                    Düzenle
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.debtBtn}
                  onPress={() => handleDeleteOpeningDebt(debt.id)}
                >
                  <Text style={{ color: theme.colors.error, fontSize: 16 }}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 8,
  },
  debtRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    gap: 8,
  },
  debtInfo: { flex: 1 },
  debtCard: { fontSize: 13, fontWeight: "600" },
  debtNote: { fontSize: 11, marginTop: 2 },
  debtBtn: { padding: 4 },
  summaryCard: { borderRadius: 16, padding: 16, marginBottom: 14 },
  summaryTitle: { fontSize: 14, fontWeight: "700", marginBottom: 12 },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  summaryItem: { width: "47%", gap: 4 },
  summaryLabel: { fontSize: 11 },
  actionsGrid: { flexDirection: "column", gap: 8, marginBottom: 12 },
  actionBtn: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, gap: 12 },
  actionIcon: { fontSize: 22 },
  actionLabel: { fontSize: 14, fontWeight: "700" },
  empty: { paddingTop: 40, alignItems: "center" },
  emptyText: { textAlign: "center" },
  cardItem: { borderRadius: 14, padding: 14, marginBottom: 10 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { fontSize: 16, fontWeight: "700" },
  cardDates: { alignItems: "flex-end", gap: 2 },
  cardDateText: { fontSize: 11 },
  divider: { marginVertical: 10 },
  statsRow: { flexDirection: "row", alignItems: "center" },
  statItem: { flex: 1, alignItems: "center", gap: 3 },
  statLabel: { fontSize: 11, textAlign: "center" },
  statSep: { width: 1, height: 36 },
  pmtBlock: { borderRadius: 10, padding: 12, marginBottom: 10 },
  pmtHeader: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  pmtRow: { flexDirection: "row", alignItems: "center", paddingVertical: 5, gap: 8 },
  pmtInfo: { flex: 1 },
  pmtDate: { fontSize: 13, fontWeight: "600" },
  pmtNote: { fontSize: 11, marginTop: 1 },
  pmtDelete: { padding: 4 },
});
