import React from "react";
import { View, StyleSheet, Alert, TouchableOpacity } from "react-native";
import { Text, useTheme, FAB, IconButton, Divider } from "react-native-paper";
import { router } from "expo-router";
import { AppScreen, MoneyText } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import { getMonthlyDebtPaymentTotal } from "../../src/services/financeCalculator";
import dayjs from "dayjs";

export default function DebtsScreen() {
  const theme = useTheme();
  const debts = useAppStore((s) => s.debts);
  const debtPayments = useAppStore((s) => s.debtPayments);
  const removeDebt = useAppStore((s) => s.removeDebt);
  const markDebtPaymentAsPaid = useAppStore((s) => s.markDebtPaymentAsPaid);
  const removeDebtPayment = useAppStore((s) => s.removeDebtPayment);

  const handleMarkPaid = (id: string, name: string) => {
    Alert.alert(
      "Ödeme Onayla",
      `"${name}" için bu ayki ödemeyi tamamladınız mı?`,
      [
        { text: "İptal", style: "cancel" },
        {
          text: "Ödendi",
          onPress: () => markDebtPaymentAsPaid(id),
        },
      ]
    );
  };

  const thisMonthPayment = getMonthlyDebtPaymentTotal(debts);
  const totalRemaining = debts
    .filter((d) => !d.isCompleted)
    .reduce((sum, debt) => sum + debt.monthlyPayment * debt.remainingMonthCount, 0);

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      "Borcu Sil",
      `"${name}" borcunu silmek istediğinize emin misiniz?`,
      [
        { text: "İptal", style: "cancel" },
        { text: "Sil", style: "destructive", onPress: () => removeDebt(id) },
      ]
    );
  };

  const handleDeletePayment = (paymentId: string) => {
    Alert.alert("Ödemeyi Geri Al", "Bu ödemeyi silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeDebtPayment(paymentId) },
    ]);
  };

  return (
    <AppScreen style={styles.screen}>
      {/* Summary */}
      <View style={[styles.summaryCard, { backgroundColor: theme.colors.elevation.level2 }]}>
        <Text style={[styles.summaryTitle, { color: theme.colors.onSurfaceVariant }]}>
          GENEL BAKIŞ
        </Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
              Bu Ay Ödenecek
            </Text>
            <MoneyText amount={thisMonthPayment} size="medium" color={theme.colors.error} />
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.colors.outline }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: theme.colors.onSurfaceVariant }]}>
              Kalan Toplam
            </Text>
            <MoneyText amount={totalRemaining} size="medium" />
          </View>
        </View>
      </View>

      {/* Debt List */}
      {debts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
            Henüz borç eklenmedi.{"\n"}Sağ alttaki butona basarak borç ekleyin.
          </Text>
        </View>
      ) : (
        debts.map((debt) => (
          <View
            key={debt.id}
            style={[styles.debtItem, { backgroundColor: theme.colors.elevation.level2 }]}
          >
            {/* Header row */}
            <View style={styles.debtHeader}>
              <View style={styles.debtTitleBlock}>
                <View style={styles.debtNameRow}>
                  {debt.isCompleted && (
                    <View style={[styles.completedDot, { backgroundColor: theme.colors.secondary }]} />
                  )}
                  <Text style={[styles.debtName, { color: theme.colors.primary }]} numberOfLines={1}>
                    {debt.name}
                  </Text>
                </View>
                <Text style={[styles.debtMeta, { color: theme.colors.onSurfaceVariant }]}>
                  İlk Ödeme: {dayjs(debt.firstPaymentDate).format("DD MMM YYYY")}
                </Text>
              </View>
              <View style={styles.headerActions}>
                {!debt.isCompleted && (
                  <TouchableOpacity
                    style={[styles.paidChip, { backgroundColor: theme.colors.secondaryContainer }]}
                    onPress={() => handleMarkPaid(debt.id, debt.name)}
                  >
                    <Text style={[styles.paidChipText, { color: theme.colors.onSecondaryContainer }]}>
                      ✓ Ödendi
                    </Text>
                  </TouchableOpacity>
                )}
                <IconButton
                  icon="delete-outline"
                  iconColor={theme.colors.error}
                  size={18}
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(debt.id, debt.name)}
                />
              </View>
            </View>

            {/* Stats row */}
            <View style={styles.debtStats}>
              <View style={styles.debtStat}>
                <Text style={[styles.debtStatLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Aylık
                </Text>
                <MoneyText
                  amount={debt.monthlyPayment}
                  size="small"
                  color={theme.colors.error}
                />
              </View>
              <View style={[styles.debtStatSep, { backgroundColor: theme.colors.outline }]} />
              <View style={styles.debtStat}>
                <Text style={[styles.debtStatLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Kalan Ay
                </Text>
                <Text style={[styles.debtMonths, { color: theme.colors.onSurface }]}>
                  {debt.remainingMonthCount} ay
                </Text>
              </View>
              {debt.totalDebt ? (
                <>
                  <View style={[styles.debtStatSep, { backgroundColor: theme.colors.outline }]} />
                  <View style={styles.debtStat}>
                    <Text style={[styles.debtStatLabel, { color: theme.colors.onSurfaceVariant }]}>
                      Toplam
                    </Text>
                    <MoneyText amount={debt.totalDebt} size="small" />
                  </View>
                </>
              ) : null}
            </View>

            {debt.note ? (
              <Text style={[styles.debtNote, { color: theme.colors.onSurfaceVariant }]} numberOfLines={2}>
                {debt.note}
              </Text>
            ) : null}
            {(() => {
              const payments = debtPayments
                .filter((p) => p.debtId === debt.id)
                .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
              if (payments.length === 0) return null;
              return (
                <>
                  <Divider style={styles.divider} />
                  <Text style={[styles.historyHeader, { color: theme.colors.onSurfaceVariant }]}>
                    Ödeme Geçmişi
                  </Text>
                  {payments.map((p) => (
                    <View key={p.id} style={styles.paymentRow}>
                      <Text style={[styles.paymentDate, { color: theme.colors.onSurfaceVariant }]}>
                        {dayjs(p.paymentDate).format("DD MMM YYYY")}
                      </Text>
                      <MoneyText amount={p.amount} size="small" color={theme.colors.primary} />
                      <TouchableOpacity
                        style={styles.paymentDelete}
                        onPress={() => handleDeletePayment(p.id)}
                      >
                        <Text style={{ color: theme.colors.error, fontSize: 14 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </>
              );
            })()}
          </View>
        ))
      )}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => router.push("/debts/add")}
        color="#FFFFFF"
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: 100 },

  // ── Summary card ──────────────────────────────────────────────
  summaryCard: { borderRadius: 14, padding: 12, marginBottom: 12 },
  summaryTitle: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryItem: { flex: 1, alignItems: "center", gap: 3 },
  summaryLabel: { fontSize: 10, textAlign: "center" },
  summaryDivider: { width: 1, height: 36, marginHorizontal: 8 },

  // ── Empty state ───────────────────────────────────────────────
  empty: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 80 },
  emptyText: { textAlign: "center", lineHeight: 20, fontSize: 13 },

  // ── Debt card ─────────────────────────────────────────────────
  debtItem: { borderRadius: 12, padding: 11, marginBottom: 8 },
  debtHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  debtTitleBlock: { flex: 1, minWidth: 0 },
  debtNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  completedDot: { width: 7, height: 7, borderRadius: 4 },
  debtName: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  debtMeta: { fontSize: 10.5 },
  deleteBtn: { margin: 0, marginRight: -4 },

  // ── Stats row ─────────────────────────────────────────────────
  debtStats: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  debtStat: { flex: 1, alignItems: "center", gap: 2 },
  debtStatLabel: { fontSize: 10, textAlign: "center" },
  debtStatSep: { width: 1, height: 30, marginHorizontal: 4 },
  debtMonths: { fontSize: 13, fontWeight: "700" },
  debtNote: { fontSize: 10.5, marginTop: 4, fontStyle: "italic", opacity: 0.8 },

  // ── Payment history ───────────────────────────────────────────
  divider: { marginVertical: 8 },
  historyHeader: {
    fontSize: 9.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 2,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
    gap: 8,
  },
  paymentDate: { fontSize: 11, flex: 1 },
  paymentDelete: { padding: 4 },

  // ── Header actions ──────────────────────────────────────────────
  headerActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  paidChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },
  paidChipText: { fontSize: 11, fontWeight: "700" },
  fab: { position: "absolute", bottom: 24, right: 16 },
});
