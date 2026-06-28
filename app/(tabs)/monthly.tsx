import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { Text, useTheme, Divider } from "react-native-paper";
import { AppScreen } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  getCardStatementDebtRaw,
  getCardPaymentsDueForMonth,
  getTotalPaymentsDueForMonth,
} from "../../src/services/financeCalculator";
import dayjs from "dayjs";
import "dayjs/locale/tr";

dayjs.locale("tr");

function fmt(amount: number) {
  return (
    new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount) + " ₺"
  );
}

export default function MonthlyScreen() {
  const theme = useTheme();
  const [selectedMonth, setSelectedMonth] = useState(dayjs().format("YYYY-MM"));

  const expenses = useAppStore((s) => s.expenses);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const creditCards = useAppStore((s) => s.creditCards);
  const debts = useAppStore((s) => s.debts);
  const openingDebts = useAppStore((s) => s.openingDebts);
  const cardStatementDayOverrides = useAppStore((s) => s.cardStatementDayOverrides);

  const monthLabel = (m: string) => dayjs(m + "-01").format("MMMM YYYY");
  const prevMonth = () =>
    setSelectedMonth(dayjs(selectedMonth + "-01").subtract(1, "month").format("YYYY-MM"));
  const nextMonth = () =>
    setSelectedMonth(dayjs(selectedMonth + "-01").add(1, "month").format("YYYY-MM"));

  // ── Section 1: Payments Due This Month ────────────────────────────────────
  // Card payments due = previous month's statement (statement month = selectedMonth - 1)
  const cardPaymentsDue = getCardPaymentsDueForMonth(
    installmentPurchases,
    expenses,
    creditCards,
    selectedMonth,
    openingDebts,
    cardStatementDayOverrides
  );
  // Loan / debt payments due this month
  const debtRows = debts.map((debt) => {
    const schedule = debt.originalMonthCount ?? debt.remainingMonthCount;
    const firstPaymentMonth = dayjs(debt.firstPaymentDate).format("YYYY-MM");
    const monthsPassed = dayjs(selectedMonth + "-01").diff(
      dayjs(firstPaymentMonth + "-01"),
      "month"
    );
    const remainingForMonth = schedule - monthsPassed;
    const isDue = remainingForMonth >= 1 && remainingForMonth <= schedule;
    return { debt, isDue, remainingForMonth };
  });
  const totalCashOutflow = getTotalPaymentsDueForMonth(
    installmentPurchases,
    expenses,
    debts,
    creditCards,
    selectedMonth,
    openingDebts,
    cardStatementDayOverrides
  );

  // ── Section 2: Statement Debts Created This Month (info only) ─────────────
  const statementsCreated = creditCards.map((card) => ({
    card,
    amount: getCardStatementDebtRaw(
      installmentPurchases,
      expenses,
      card,
      selectedMonth,
      openingDebts,
      cardStatementDayOverrides
    ),
  }));
  const totalStatementsCreated = statementsCreated.reduce((s, c) => s + c.amount, 0);

  const BG = theme.colors.elevation.level2;
  const VARIANT = theme.colors.onSurfaceVariant;

  return (
    <AppScreen>
      {/* ── Month Navigation ── */}
      <View style={S.monthNav}>
        <TouchableOpacity style={S.monthArrow} onPress={prevMonth}>
          <Text style={[S.monthArrowText, { color: theme.colors.primary }]}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedMonth(dayjs().format("YYYY-MM"))}>
          <Text style={[S.monthLabel, { color: theme.colors.onSurface }]}>
            {monthLabel(selectedMonth)}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={S.monthArrow} onPress={nextMonth}>
          <Text style={[S.monthArrowText, { color: theme.colors.primary }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ── SECTION 1: Payments Due This Month ── */}
      <View style={[S.sectionCard, { backgroundColor: BG }]}>
        <Text style={[S.sectionCardTitle, { color: theme.colors.primary }]}>
          Bu Ay Ödenecekler
        </Text>

        {/* Credit Cards */}
        <Text style={[S.subHeader, { color: VARIANT }]}>Kredi Kartları</Text>
        {cardPaymentsDue.length === 0 ? (
          <Text style={[S.empty, { color: VARIANT }]}>Kart eklenmedi</Text>
        ) : (
          cardPaymentsDue.map(({ card, statementMonth, amount }) => (
            <View key={card.id} style={S.row}>
              <View style={S.rowLeft}>
                <Text style={[S.rowName, { color: theme.colors.onSurface }]}>
                  💳 {card.name}
                </Text>
                <Text style={[S.rowSub, { color: VARIANT }]}>
                  {monthLabel(statementMonth)} ekstresi
                </Text>
              </View>
              <Text
                style={[
                  S.rowAmt,
                  { color: amount > 0 ? theme.colors.error : VARIANT },
                ]}
              >
                {fmt(amount)}
              </Text>
            </View>
          ))
        )}

        {/* Loans & Debts */}
        {debtRows.some((r) => r.isDue) && (
          <>
            <Divider style={S.divider} />
            <Text style={[S.subHeader, { color: VARIANT }]}>Krediler / Borçlar</Text>
            {debtRows
              .filter((r) => r.isDue)
              .map(({ debt, remainingForMonth }) => (
                <View key={debt.id} style={S.row}>
                  <View style={S.rowLeft}>
                    <Text style={[S.rowName, { color: theme.colors.onSurface }]}>
                      🏦 {debt.name}
                    </Text>
                    <Text style={[S.rowSub, { color: VARIANT }]}>
                      {remainingForMonth} ay kaldı
                    </Text>
                  </View>
                  <Text style={[S.rowAmt, { color: theme.colors.onSurface }]}>
                    {fmt(debt.monthlyPayment)}
                  </Text>
                </View>
              ))}
          </>
        )}

        <Divider style={S.divider} />
        <View style={S.totalRow}>
          <Text style={[S.totalLabel, { color: theme.colors.onSurface }]}>
            Toplam Nakit Çıkışı
          </Text>
          <Text style={[S.totalAmt, { color: theme.colors.error }]}>
            {fmt(totalCashOutflow)}
          </Text>
        </View>
      </View>

      {/* ── SECTION 2: Statement Debts Created This Month (info only) ── */}
      <View style={[S.sectionCard, { backgroundColor: BG, marginTop: 16 }]}>
        <Text style={[S.sectionCardTitle, { color: theme.colors.secondary }]}>
          Bu Ay Oluşan Ekstre Borçları
        </Text>
        <Text style={[S.infoNote, { color: VARIANT }]}>
          Nakit çıkışına dahil değildir — bir sonraki ödeme dönemini etkiler.
        </Text>

        {statementsCreated.length === 0 ? (
          <Text style={[S.empty, { color: VARIANT }]}>Kart eklenmedi</Text>
        ) : (
          statementsCreated.map(({ card, amount }) => (
            <View key={card.id} style={S.row}>
              <View style={S.rowLeft}>
                <Text style={[S.rowName, { color: theme.colors.onSurface }]}>
                  💳 {card.name}
                </Text>
                <Text style={[S.rowSub, { color: VARIANT }]}>
                  Kesim: {card.statementDay}. | Ödeme: {card.dueDay}.
                </Text>
              </View>
              <Text
                style={[
                  S.rowAmt,
                  { color: amount > 0 ? theme.colors.secondary : VARIANT },
                ]}
              >
                {fmt(amount)}
              </Text>
            </View>
          ))
        )}

        {statementsCreated.length > 0 && (
          <>
            <Divider style={S.divider} />
            <View style={S.totalRow}>
              <Text style={[S.totalLabel, { color: VARIANT }]}>Toplam Ekstre Borcu</Text>
              <Text style={[S.totalAmt, { color: theme.colors.secondary }]}>
                {fmt(totalStatementsCreated)}
              </Text>
            </View>
          </>
        )}
      </View>
    </AppScreen>
  );
}

const S = StyleSheet.create({
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  monthArrow: { padding: 8 },
  monthArrowText: { fontSize: 28, fontWeight: "300", lineHeight: 32 },
  monthLabel: { fontSize: 18, fontWeight: "700" },
  sectionCard: { borderRadius: 16, padding: 16 },
  sectionCardTitle: { fontSize: 15, fontWeight: "700", marginBottom: 12 },
  subHeader: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
  },
  rowLeft: { flex: 1, paddingRight: 8 },
  rowName: { fontSize: 14, fontWeight: "600" },
  rowSub: { fontSize: 11, marginTop: 2 },
  rowAmt: { fontSize: 15, fontWeight: "700" },
  divider: { marginVertical: 10 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 14, fontWeight: "700" },
  totalAmt: { fontSize: 17, fontWeight: "700" },
  empty: { fontSize: 13, paddingVertical: 6 },
  infoNote: { fontSize: 12, marginBottom: 12, fontStyle: "italic" },
});
