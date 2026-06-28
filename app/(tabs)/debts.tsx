import React from "react";
import { View, StyleSheet, Alert, TouchableOpacity } from "react-native";
import { Text, useTheme, FAB, IconButton, Divider, Button } from "react-native-paper";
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
        <Text style={[styles.summaryTitle, { color: theme.colors.primary }]}>
          Genel Bakış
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
              Kalan Toplam Borç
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
            <View style={styles.debtHeader}>
              <View style={styles.debtTitleBlock}>
                <Text style={[styles.debtName, { color: theme.colors.primary }]}>
                  {debt.name}
                </Text>
                <Text style={[styles.debtMeta, { color: theme.colors.onSurfaceVariant }]}>
                  İlk Ödeme: {dayjs(debt.firstPaymentDate).format("DD MMM YYYY")}
                </Text>
              </View>
              <IconButton
                icon="delete-outline"
                iconColor={theme.colors.error}
                size={20}
                onPress={() => handleDelete(debt.id, debt.name)}
              />
            </View>
            <Divider style={styles.divider} />
            <View style={styles.debtStats}>
              <View style={styles.debtStat}>
                <Text style={[styles.debtStatLabel, { color: theme.colors.onSurfaceVariant }]}>
                  Aylık Ödeme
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
                  <View
                    style={[styles.debtStatSep, { backgroundColor: theme.colors.outline }]}
                  />
                  <View style={styles.debtStat}>
                    <Text
                      style={[styles.debtStatLabel, { color: theme.colors.onSurfaceVariant }]}
                    >
                      Toplam Borç
                    </Text>
                    <MoneyText amount={debt.totalDebt} size="small" />
                  </View>
                </>
              ) : null}
            </View>
            {debt.note ? (
              <Text style={[styles.debtNote, { color: theme.colors.onSurfaceVariant }]}>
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
                      <View style={styles.paymentInfo}>
                        <Text style={[styles.paymentDate, { color: theme.colors.onSurface }]}>
                          {dayjs(p.paymentDate).format("DD MMM YYYY")}
                        </Text>
                      </View>
                      <MoneyText amount={p.amount} size="small" color={theme.colors.primary} />
                      <TouchableOpacity
                        style={styles.paymentDelete}
                        onPress={() => handleDeletePayment(p.id)}
                      >
                        <Text style={{ color: theme.colors.error, fontSize: 16 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </>
              );
            })()}
            {debt.isCompleted ? (
              <View style={[styles.completedBadge, { backgroundColor: theme.colors.secondaryContainer }]}>
                <Text style={[styles.completedText, { color: theme.colors.onSecondaryContainer }]}>
                  ✓ Tamamlandı
                </Text>
              </View>
            ) : (
              <Button
                mode="contained-tonal"
                compact
                onPress={() => handleMarkPaid(debt.id, debt.name)}
                style={styles.paidBtn}
                icon="check"
              >
                Ödendi
              </Button>
            )}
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
  summaryCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: { fontSize: 14, fontWeight: "700", marginBottom: 14 },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { fontSize: 11, marginBottom: 5, textAlign: "center" },
  summaryDivider: { width: 1, height: 40 },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  emptyText: { textAlign: "center", lineHeight: 22 },
  debtItem: { borderRadius: 14, padding: 14, marginBottom: 10 },
  debtHeader: { flexDirection: "row", alignItems: "center" },
  debtTitleBlock: { flex: 1 },
  debtName: { fontSize: 16, fontWeight: "700" },
  debtMeta: { fontSize: 12, marginTop: 2 },
  divider: { marginVertical: 10 },
  debtStats: { flexDirection: "row", alignItems: "center" },
  debtStat: { flex: 1, alignItems: "center" },
  debtStatLabel: { fontSize: 11, marginBottom: 4, textAlign: "center" },
  debtStatSep: { width: 1, height: 36 },
  debtMonths: { fontSize: 14, fontWeight: "700" },
  debtNote: { fontSize: 12, marginTop: 8, fontStyle: "italic" },
  completedBadge: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  completedText: { fontSize: 12, fontWeight: "700" },
  paidBtn: { marginTop: 10, alignSelf: "flex-start" },
  fab: { position: "absolute", bottom: 24, right: 16 },
  historyHeader: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 4,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    gap: 8,
  },
  paymentInfo: { flex: 1 },
  paymentDate: { fontSize: 13 },
  paymentDelete: { padding: 4 },
});
