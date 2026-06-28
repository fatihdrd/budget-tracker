import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import { Text, useTheme, FAB, TextInput, Button } from "react-native-paper";
import { router } from "expo-router";
import { AppScreen, MoneyText } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import {
  getDailySpendTotal,
  getInstallmentCurrentIndex,
} from "../../src/services/financeCalculator";
import type { InstallmentPurchase } from "../../src/types";
import dayjs from "dayjs";
import "dayjs/locale/tr";

dayjs.locale("tr");

const CATEGORY_ICONS: Record<string, string> = {
  sigara: "🚬",
  market: "🛒",
  yemek: "🍔",
  terzi: "🧵",
  kuafor: "💈",
  araba: "🚗",
  alisveris: "�️",
  tatil: "✈️",
  kahve: "☕",
  "duzenli odeme": "�",
  fatura: "🏠",
  tasima: "�",
  saglik: "�",
  diger: "📦",
};

function SetBudgetModal({
  visible,
  currentLimit,
  onDismiss,
}: {
  visible: boolean;
  currentLimit: number;
  onDismiss: () => void;
}) {
  const [value, setValue] = useState(currentLimit > 0 ? String(currentLimit) : "");
  const setGlobalDailyLimit = useAppStore((s) => s.setGlobalDailyLimit);

  const handleSave = async () => {
    const amount = parseFloat(value);
    if (!isNaN(amount) && amount > 0) {
      await setGlobalDailyLimit(amount);
      onDismiss();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Günlük Limit Belirle</Text>
          <TextInput
            label="Limit (₺)"
            value={value}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            mode="outlined"
            style={styles.modalInput}
          />
          <View style={styles.modalButtons}>
            <Button onPress={onDismiss}>İptal</Button>
            <Button mode="contained" onPress={handleSave}>
              Kaydet
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function TodayScreen() {
  const theme = useTheme();
  const [selectedDate, setSelectedDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);

  const expenses = useAppStore((s) => s.expenses);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const globalDailyLimit = useAppStore((s) => s.globalDailyLimit);
  const removeExpense = useAppStore((s) => s.removeExpense);
  const removeInstallmentPurchase = useAppStore((s) => s.removeInstallmentPurchase);

  const dayExpenses = [...expenses.filter((e) => e.date === selectedDate)].sort(
    (a, b) => b.amount - a.amount
  );
  const dayInstallments = [...installmentPurchases.filter((i) => i.purchaseDate === selectedDate)].sort(
    (a, b) => b.monthlyAmount - a.monthlyAmount
  );

  type DayItem =
    | { kind: "expense"; data: (typeof dayExpenses)[0] }
    | { kind: "installment"; data: InstallmentPurchase };

  const allItems: DayItem[] = [
    ...dayExpenses.map((e) => ({ kind: "expense" as const, data: e })),
    ...dayInstallments.map((i) => ({ kind: "installment" as const, data: i })),
  ].filter((item) =>
    selectedCategory === null ? true : item.data.category === selectedCategory
  );

  const dayTotal = getDailySpendTotal(expenses, installmentPurchases, selectedDate);
  const dailyLimit = globalDailyLimit;
  const remaining = dailyLimit - dayTotal;

  const activeCategories = [
    ...new Set([
      ...dayExpenses.map((e) => e.category),
      ...dayInstallments.map((i) => i.category),
    ]),
  ];

  const isToday = selectedDate === dayjs().format("YYYY-MM-DD");

  const handleDeleteExpense = (id: string) => {
    Alert.alert("Harcamayı Sil", "Bu harcamayı silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeExpense(id) },
    ]);
  };

  const handleDeleteInstallment = (id: string) => {
    Alert.alert("Taksiti Sil", "Bu taksitli alışverişi silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeInstallmentPurchase(id) },
    ]);
  };

  return (
    <AppScreen>
      {/* Date Navigation */}
      <View style={styles.dateNav}>
        <TouchableOpacity
          style={styles.dateArrow}
          onPress={() => setSelectedDate(dayjs(selectedDate).subtract(1, "day").format("YYYY-MM-DD"))}
        >
          <Text style={[styles.dateArrowText, { color: theme.colors.primary }]}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedDate(dayjs().format("YYYY-MM-DD"))}>
          <Text style={[styles.dateCenter, { color: isToday ? theme.colors.primary : theme.colors.onSurface }]}>
            {isToday ? "Bugün — " : ""}{dayjs(selectedDate).format("DD MMM YYYY")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.dateArrow}
          onPress={() => setSelectedDate(dayjs(selectedDate).add(1, "day").format("YYYY-MM-DD"))}
        >
          <Text style={[styles.dateArrowText, { color: theme.colors.primary }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Limit Button */}
      <TouchableOpacity
        style={styles.limitBtn}
        onPress={() => setBudgetModalVisible(true)}
      >
        <Text style={{ color: theme.colors.secondary, fontSize: 13, fontWeight: "600" }}>
          {dailyLimit > 0 ? "Limiti Düzenle" : "+ Günlük Limit Belirle"}
        </Text>
      </TouchableOpacity>

      {/* Stats Card */}
      <View style={[styles.statsCard, { backgroundColor: theme.colors.elevation.level2 }]}>
        <View style={styles.statsTopRow}>
          <View>
            <Text style={[styles.statsMainLabel, { color: theme.colors.onSurfaceVariant }]}>
              Günlük Harcama
            </Text>
            <MoneyText amount={dayTotal} size="large" color={theme.colors.error} />
          </View>
          {dailyLimit > 0 && (
            <View style={styles.statsRightCol}>
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant }]}>Limit</Text>
              <MoneyText amount={dailyLimit} size="small" />
              <Text style={[styles.statLabel, { color: theme.colors.onSurfaceVariant, marginTop: 6 }]}>Kalan</Text>
              <MoneyText
                amount={remaining}
                size="small"
                color={remaining < 0 ? theme.colors.error : "#4CAF50"}
              />
            </View>
          )}
        </View>
      </View>

      {/* Category Filter */}
      {activeCategories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          <TouchableOpacity
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedCategory === null
                    ? theme.colors.primary
                    : theme.colors.elevation.level2,
              },
            ]}
            onPress={() => setSelectedCategory(null)}
          >
            <Text
              style={[
                styles.chipText,
                { color: selectedCategory === null ? "#fff" : theme.colors.onSurface },
              ]}
            >
              Tümü
            </Text>
          </TouchableOpacity>
          {activeCategories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedCategory === cat
                      ? theme.colors.primary
                      : theme.colors.elevation.level2,
                },
              ]}
              onPress={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
            >
              <Text style={styles.chipIcon}>{CATEGORY_ICONS[cat] ?? "📦"}</Text>
              <Text
                style={[
                  styles.chipText,
                  { color: selectedCategory === cat ? "#fff" : theme.colors.onSurface },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Section Header */}
      <Text style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}>
        {allItems.length > 0 ? `${allItems.length} Harcama` : "Bu gün için harcama yok"}
      </Text>

      {/* Unified List */}
      {allItems.map((item) => {
        if (item.kind === "expense") {
          const expense = item.data;
          return (
            <View
              key={expense.id}
              style={[styles.expenseItem, { backgroundColor: theme.colors.elevation.level2 }]}
            >
              <Text style={styles.categoryIcon}>{CATEGORY_ICONS[expense.category] ?? "📦"}</Text>
              <View style={styles.expenseInfo}>
                <Text style={[styles.expenseName, { color: theme.colors.onSurface }]}>
                  {expense.note ?? expense.category}
                </Text>
                <Text style={[styles.expenseMeta, { color: theme.colors.onSurfaceVariant }]}>
                  {expense.note ? `${expense.category} · ` : ""}
                  {expense.paymentType === "credit_card" ? "💳 kart" : "💵 nakit"}
                </Text>
              </View>
              <View style={styles.expenseRight}>
                <MoneyText amount={expense.amount} size="small" color={theme.colors.error} />
                <TouchableOpacity onPress={() => handleDeleteExpense(expense.id)} style={styles.deleteBtn}>
                  <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }

        const inst = item.data;
        const currentIndex = getInstallmentCurrentIndex(inst);
        const total = inst.installmentCount ?? inst.remainingInstallmentCount;
        return (
          <View
            key={inst.id}
            style={[styles.expenseItem, { backgroundColor: theme.colors.elevation.level2 }]}
          >
            <Text style={styles.categoryIcon}>{CATEGORY_ICONS[inst.category] ?? "📦"}</Text>
            <View style={styles.expenseInfo}>
              <Text style={[styles.expenseName, { color: theme.colors.onSurface }]}>
                {inst.note ?? inst.category}
              </Text>
              <Text style={[styles.expenseMeta, { color: theme.colors.onSurfaceVariant }]}>
                {inst.note ? `${inst.category} · ` : ""}💳 taksit {currentIndex}/{total}
              </Text>
            </View>
            <View style={styles.expenseRight}>
              <MoneyText amount={inst.monthlyAmount} size="small" color={theme.colors.error} />
              <TouchableOpacity onPress={() => handleDeleteInstallment(inst.id)} style={styles.deleteBtn}>
                <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 14 }}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => router.push({ pathname: "/expenses/add", params: { date: selectedDate } } as any)}
        color="#FFFFFF"
      />

      <SetBudgetModal
        visible={budgetModalVisible}
        currentLimit={globalDailyLimit}
        onDismiss={() => setBudgetModalVisible(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  dateNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  dateArrow: { padding: 8 },
  dateArrowText: { fontSize: 26, fontWeight: "300", lineHeight: 30 },
  dateCenter: { fontSize: 15, fontWeight: "700" },
  limitBtn: { alignSelf: "flex-end", marginBottom: 10 },
  statsCard: { borderRadius: 14, padding: 14, marginBottom: 14 },
  statsTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  statsMainLabel: { fontSize: 11, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.6 },
  statsRightCol: { alignItems: "flex-end" },
  statLabel: { fontSize: 11 },
  filterScroll: { marginBottom: 10 },
  filterContent: { gap: 6, paddingVertical: 2, paddingHorizontal: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    gap: 4,
  },
  chipIcon: { fontSize: 12 },
  chipText: { fontSize: 11, fontWeight: "600" },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  expenseItem: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 6,
    gap: 10,
  },
  categoryIcon: { fontSize: 20 },
  expenseInfo: { flex: 1 },
  expenseName: { fontSize: 14, fontWeight: "600" },
  expenseMeta: { fontSize: 12, marginTop: 1 },
  expenseRight: { alignItems: "flex-end", gap: 4 },
  deleteBtn: { padding: 2 },
  fab: { position: "absolute", bottom: 24, right: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#22223A",
    borderRadius: 16,
    padding: 24,
    width: "100%",
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#FFFFFF", marginBottom: 16 },
  modalInput: { marginBottom: 16 },
  modalButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
});
