import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  ScrollView,
} from "react-native";
import { Text, useTheme, Divider, Button } from "react-native-paper";
import { AppScreen, DatePickerInput } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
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

// ── Types ─────────────────────────────────────────────────────────────────────

type PaymentFilter = "all" | "cash" | "credit_card";

interface UnifiedItem {
  id: string;
  kind: "expense" | "installment";
  category: string;
  amount: number;
  note?: string;
  date: string;
  paymentType: "cash" | "credit_card";
  cardName?: string;
  installmentCount?: number;
  monthlyAmount?: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const ICONS: Record<string, string> = {
  sigara: "🚬", market: "🛒", yemek: "🍔", terzi: "🧵", kuafor: "💈",
  araba: "🚗", alisveris: "🛍️", tatil: "✈️", kahve: "☕",
  "duzenli odeme": "🔄", fatura: "🏠", tasima: "🚌", saglik: "💊", diger: "📦",
};

// ── PickerModal ───────────────────────────────────────────────────────────────

function PickerModal({
  visible, title, options, selected, onSelect, onDismiss,
}: {
  visible: boolean; title: string;
  options: { label: string; value: string }[];
  selected: string; onSelect: (v: string) => void; onDismiss: () => void;
}) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={PS.overlay}>
        <View style={[PS.sheet, { backgroundColor: theme.colors.elevation.level3 }]}>
          <Text style={[PS.title, { color: theme.colors.onSurface }]}>{title}</Text>
          <FlatList
            data={options}
            keyExtractor={(o) => o.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[PS.option, item.value === selected && { backgroundColor: theme.colors.primaryContainer }]}
                onPress={() => { onSelect(item.value); onDismiss(); }}
              >
                <Text style={[PS.optionText, { color: item.value === selected ? theme.colors.onPrimaryContainer : theme.colors.onSurface }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
          />
          <Button onPress={onDismiss} style={{ marginTop: 8 }}>Kapat</Button>
        </View>
      </View>
    </Modal>
  );
}

const PS = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "70%" },
  title: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  option: { paddingVertical: 12, paddingHorizontal: 8, borderRadius: 8 },
  optionText: { fontSize: 14 },
});

// ── Category Detail Modal ─────────────────────────────────────────────────────

function CategoryDetailModal({
  category, items, visible, onDismiss,
}: {
  category: string; items: UnifiedItem[]; visible: boolean; onDismiss: () => void;
}) {
  const theme = useTheme();
  const VARIANT = theme.colors.onSurfaceVariant;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={DM.overlay}>
        <View style={[DM.sheet, { backgroundColor: theme.colors.elevation.level2 }]}>
          <View style={DM.header}>
            <Text style={[DM.title, { color: theme.colors.primary }]}>
              {ICONS[category] ?? "📦"} {category}
            </Text>
            <TouchableOpacity onPress={onDismiss} style={DM.closeBtn}>
              <Text style={{ color: VARIANT, fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
            {items.map((item, idx) => (
              <View key={item.id}>
                {idx > 0 && <Divider />}
                <View style={DM.item}>
                  <View style={DM.itemTop}>
                    <Text style={[DM.itemName, { color: theme.colors.onSurface }]} numberOfLines={1}>
                      {item.note ?? item.category}
                    </Text>
                    <Text style={[DM.itemAmt, { color: theme.colors.error }]}>{fmt(item.amount)}</Text>
                  </View>
                  <Text style={[DM.itemMeta, { color: VARIANT }]}>
                    {dayjs(item.date).format("DD MMM YYYY")}
                    {item.paymentType === "credit_card"
                      ? `  ·  💳 ${item.cardName ?? "Kart"}`
                      : "  ·  💵 Nakit"}
                  </Text>
                  {item.kind === "installment" && item.installmentCount && (
                    <Text style={[DM.itemInstallment, { color: theme.colors.primary }]}>
                      {item.installmentCount} taksit  ·  {fmt(item.monthlyAmount ?? 0)}/ay
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const DM = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "80%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  title: { fontSize: 16, fontWeight: "700" },
  closeBtn: { padding: 4 },
  item: { paddingVertical: 12 },
  itemTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  itemName: { flex: 1, fontSize: 14, fontWeight: "600" },
  itemAmt: { fontSize: 14, fontWeight: "700" },
  itemMeta: { fontSize: 12, marginTop: 3 },
  itemInstallment: { fontSize: 12, marginTop: 3 },
});

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function StatisticsScreen() {
  const theme = useTheme();
  const expenses = useAppStore((s) => s.expenses);
  const installmentPurchases = useAppStore((s) => s.installmentPurchases);
  const creditCards = useAppStore((s) => s.creditCards);

  const today = dayjs().format("YYYY-MM-DD");
  const firstOfMonth = dayjs().startOf("month").format("YYYY-MM-DD");

  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [selectedCardId, setSelectedCardId] = useState("all");
  const [cardPickerVisible, setCardPickerVisible] = useState(false);
  const [detailCategory, setDetailCategory] = useState<string | null>(null);

  const cardOptions = [
    { label: "Tüm Kartlar", value: "all" },
    ...creditCards.map((c) => ({ label: c.name, value: c.id })),
  ];
  const selectedCardLabel = cardOptions.find((o) => o.value === selectedCardId)?.label ?? "Tüm Kartlar";

  // ── Filtered items ─────────────────────────────────────────────────────────
  const filteredItems = useMemo<UnifiedItem[]>(() => {
    const items: UnifiedItem[] = [];

    if (paymentFilter !== "credit_card") {
      for (const e of expenses) {
        if (e.paymentType !== "cash") continue;
        if (e.date < startDate || e.date > endDate) continue;
        items.push({ id: e.id, kind: "expense", category: e.category, amount: e.amount, note: e.note, date: e.date, paymentType: "cash" });
      }
    }

    if (paymentFilter !== "cash") {
      for (const e of expenses) {
        if (e.paymentType !== "credit_card") continue;
        if (selectedCardId !== "all" && e.cardId !== selectedCardId) continue;
        if (e.date < startDate || e.date > endDate) continue;
        const card = creditCards.find((c) => c.id === e.cardId);
        items.push({ id: e.id, kind: "expense", category: e.category, amount: e.amount, note: e.note, date: e.date, paymentType: "credit_card", cardName: card?.name });
      }

      for (const inst of installmentPurchases) {
        if (selectedCardId !== "all" && inst.cardId !== selectedCardId) continue;
        const pDate = inst.purchaseDate;
        if (!pDate || pDate < startDate || pDate > endDate) continue;
        const count = inst.installmentCount ?? inst.remainingInstallmentCount;
        const totalAmt = inst.totalAmount ?? inst.monthlyAmount * count;
        const card = creditCards.find((c) => c.id === inst.cardId);
        items.push({ id: inst.id, kind: "installment", category: inst.category, amount: totalAmt, note: inst.note, date: pDate, paymentType: "credit_card", cardName: card?.name, installmentCount: count, monthlyAmount: inst.monthlyAmount });
      }
    }

    return items;
  }, [expenses, installmentPurchases, creditCards, startDate, endDate, paymentFilter, selectedCardId]);

  // ── Aggregations ───────────────────────────────────────────────────────────
  const grandTotal = filteredItems.reduce((s, i) => s + i.amount, 0);
  const txCount = filteredItems.length;
  const avgAmount = txCount > 0 ? grandTotal / txCount : 0;

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; items: UnifiedItem[] }> = {};
    for (const item of filteredItems) {
      if (!map[item.category]) map[item.category] = { amount: 0, items: [] };
      map[item.category].amount += item.amount;
      map[item.category].items.push(item);
    }
    return Object.entries(map)
      .map(([cat, v]) => ({ category: cat, amount: v.amount, items: v.items }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredItems]);

  const biggestPurchases = useMemo(() =>
    [...filteredItems].sort((a, b) => b.amount - a.amount).slice(0, 5),
    [filteredItems]
  );

  const maxCatAmount = categoryBreakdown[0]?.amount ?? 1;
  const VARIANT = theme.colors.onSurfaceVariant;
  const BG = theme.colors.elevation.level2;

  const detailItems = detailCategory
    ? categoryBreakdown.find((c) => c.category === detailCategory)?.items ?? []
    : [];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <AppScreen>
      {/* ── Filters ── */}
      <View style={[S.card, { backgroundColor: BG }]}>
        <Text style={[S.cardTitle, { color: theme.colors.primary }]}>Filtreler</Text>

        <View style={S.dateRow}>
          <View style={S.flex}><DatePickerInput label="Başlangıç" value={startDate} onChange={setStartDate} /></View>
          <Text style={[S.sep, { color: VARIANT }]}>→</Text>
          <View style={S.flex}><DatePickerInput label="Bitiş" value={endDate} onChange={setEndDate} /></View>
        </View>

        <View style={S.chipRow}>
          {(["all", "cash", "credit_card"] as PaymentFilter[]).map((v) => (
            <TouchableOpacity
              key={v}
              style={[S.chip, { borderColor: theme.colors.outline, backgroundColor: paymentFilter === v ? theme.colors.primaryContainer : "transparent" }]}
              onPress={() => setPaymentFilter(v)}
            >
              <Text style={{ fontSize: 12, fontWeight: "600", color: paymentFilter === v ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>
                {v === "all" ? "Tümü" : v === "cash" ? "💵 Nakit" : "💳 Kart"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {paymentFilter !== "cash" && (
          <TouchableOpacity style={[S.pickerBtn, { borderColor: theme.colors.outline }]} onPress={() => setCardPickerVisible(true)}>
            <Text style={[S.pickerLbl, { color: VARIANT }]}>💳</Text>
            <Text style={[S.pickerVal, { color: theme.colors.onSurface }]} numberOfLines={1}>{selectedCardLabel}</Text>
          </TouchableOpacity>
        )}
      </View>

      {filteredItems.length === 0 ? (
        <View style={S.empty}>
          <Text style={[S.emptyText, { color: VARIANT }]}>Seçilen dönem ve filtrede harcama bulunamadı.</Text>
        </View>
      ) : (
        <>
          {/* ── Summary ── */}
          <View style={[S.card, { backgroundColor: BG }]}>
            <Text style={[S.cardTitle, { color: theme.colors.primary }]}>Özet</Text>
            <View style={S.summaryRow}>
              <View style={S.summaryItem}>
                <Text style={[S.summaryLabel, { color: VARIANT }]}>Toplam Harcama</Text>
                <Text style={[S.summaryMain, { color: theme.colors.error }]}>{fmt(grandTotal)}</Text>
              </View>
              <View style={[S.summaryDivider, { backgroundColor: theme.colors.outline }]} />
              <View style={S.summaryItem}>
                <Text style={[S.summaryLabel, { color: VARIANT }]}>İşlem Sayısı</Text>
                <Text style={[S.summaryValue, { color: theme.colors.onSurface }]}>{txCount}</Text>
              </View>
              <View style={[S.summaryDivider, { backgroundColor: theme.colors.outline }]} />
              <View style={S.summaryItem}>
                <Text style={[S.summaryLabel, { color: VARIANT }]}>Ortalama</Text>
                <Text style={[S.summaryValue, { color: theme.colors.onSurface }]}>{fmt(avgAmount)}</Text>
              </View>
            </View>
          </View>

          {/* ── Category Breakdown ── */}
          <View style={[S.card, { backgroundColor: BG }]}>
            <Text style={[S.cardTitle, { color: theme.colors.primary }]}>Kategori Dağılımı</Text>
            {categoryBreakdown.map(({ category, amount, items }, idx) => (
              <View key={category}>
                {idx > 0 && <Divider style={S.divider} />}
                <TouchableOpacity style={S.catRow} onPress={() => setDetailCategory(category)}>
                  <View style={S.catLeft}>
                    <View style={S.catNameRow}>
                      <Text style={S.catIcon}>{ICONS[category] ?? "📦"}</Text>
                      <Text style={[S.catName, { color: theme.colors.onSurface }]}>{category}</Text>
                      <Text style={[S.catCount, { color: VARIANT }]}>{items.length}</Text>
                    </View>
                    <View style={S.barTrack}>
                      <View style={[S.barFill, { width: `${Math.round((amount / maxCatAmount) * 100)}%`, backgroundColor: theme.colors.primary }]} />
                    </View>
                  </View>
                  <View style={S.catRight}>
                    <Text style={[S.catAmt, { color: theme.colors.error }]}>{fmt(amount)}</Text>
                    <Text style={[S.catPct, { color: VARIANT }]}>%{((amount / grandTotal) * 100).toFixed(1)}</Text>
                  </View>
                  <Text style={[S.chevron, { color: VARIANT }]}>›</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* ── Biggest Purchases ── */}
          <View style={[S.card, { backgroundColor: BG }]}>
            <Text style={[S.cardTitle, { color: theme.colors.primary }]}>En Büyük Harcamalar</Text>
            {biggestPurchases.map((item, idx) => (
              <View key={item.id}>
                {idx > 0 && <Divider style={S.divider} />}
                <View style={S.bigRow}>
                  <View style={S.bigLeft}>
                    <Text style={[S.bigName, { color: theme.colors.onSurface }]} numberOfLines={1}>
                      {item.note ?? item.category}
                    </Text>
                    <Text style={[S.bigMeta, { color: VARIANT }]}>
                      {dayjs(item.date).format("DD MMM")}  ·  {item.category}
                      {item.kind === "installment" ? `  ·  ${item.installmentCount}x` : ""}
                    </Text>
                  </View>
                  <Text style={[S.bigAmt, { color: theme.colors.error }]}>{fmt(item.amount)}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      <PickerModal visible={cardPickerVisible} title="Kart Seç" options={cardOptions} selected={selectedCardId} onSelect={setSelectedCardId} onDismiss={() => setCardPickerVisible(false)} />

      {detailCategory && (
        <CategoryDetailModal category={detailCategory} items={detailItems} visible={!!detailCategory} onDismiss={() => setDetailCategory(null)} />
      )}
    </AppScreen>
  );
}

const S = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 12 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  flex: { flex: 1 },
  sep: { fontSize: 16 },
  chipRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  chip: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  pickerBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9 },
  pickerLbl: { fontSize: 14 },
  pickerVal: { flex: 1, fontSize: 13, fontWeight: "600" },
  empty: { paddingTop: 60, alignItems: "center", paddingHorizontal: 20 },
  emptyText: { textAlign: "center", fontSize: 14 },
  summaryRow: { flexDirection: "row", alignItems: "center" },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryLabel: { fontSize: 11, marginBottom: 4 },
  summaryMain: { fontSize: 17, fontWeight: "700" },
  summaryValue: { fontSize: 14, fontWeight: "700" },
  summaryDivider: { width: 1, height: 40 },
  divider: { marginVertical: 2 },
  catRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
  catLeft: { flex: 1 },
  catNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  catIcon: { fontSize: 16 },
  catName: { fontSize: 14, fontWeight: "600", flex: 1 },
  catCount: { fontSize: 11 },
  barTrack: { height: 4, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 2, overflow: "hidden" },
  barFill: { height: 4, borderRadius: 2 },
  catRight: { alignItems: "flex-end" },
  catAmt: { fontSize: 14, fontWeight: "700" },
  catPct: { fontSize: 11, marginTop: 2 },
  chevron: { fontSize: 20, marginLeft: 2 },
  bigRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
  bigLeft: { flex: 1 },
  bigName: { fontSize: 14, fontWeight: "600" },
  bigMeta: { fontSize: 12, marginTop: 2 },
  bigAmt: { fontSize: 14, fontWeight: "700" },
});
