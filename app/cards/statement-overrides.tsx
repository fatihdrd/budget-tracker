import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { Text, useTheme, TextInput, Button, Divider, FAB } from "react-native-paper";
import { AppScreen } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";
import type { CardStatementDayOverride } from "../../src/types";
import dayjs from "dayjs";
import "dayjs/locale/tr";

dayjs.locale("tr");

interface FormState {
  cardId: string;
  month: string;
  statementDay: string;
  note: string;
}

const EMPTY_FORM: FormState = {
  cardId: "",
  month: dayjs().format("YYYY-MM"),
  statementDay: "",
  note: "",
};

export default function StatementOverridesScreen() {
  const theme = useTheme();
  const creditCards = useAppStore((s) => s.creditCards);
  const overrides = useAppStore((s) => s.cardStatementDayOverrides);
  const addStatementDayOverride = useAppStore((s) => s.addStatementDayOverride);
  const updateStatementDayOverride = useAppStore((s) => s.updateStatementDayOverride);
  const removeStatementDayOverride = useAppStore((s) => s.removeStatementDayOverride);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [cardPickerVisible, setCardPickerVisible] = useState(false);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, cardId: creditCards[0]?.id ?? "" });
    setModalVisible(true);
  };

  const openEdit = (o: CardStatementDayOverride) => {
    setEditingId(o.id);
    setForm({
      cardId: o.cardId,
      month: o.month,
      statementDay: String(o.statementDay),
      note: o.note ?? "",
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    const day = parseInt(form.statementDay, 10);
    if (!form.cardId) return Alert.alert("Hata", "Kart seçiniz.");
    if (!/^\d{4}-\d{2}$/.test(form.month)) return Alert.alert("Hata", "Ay formatı: YYYY-MM");
    if (isNaN(day) || day < 1 || day > 31) return Alert.alert("Hata", "Geçerli bir gün giriniz (1-31).");

    const data = {
      cardId: form.cardId,
      month: form.month,
      statementDay: day,
      note: form.note || undefined,
    };

    if (editingId) {
      await updateStatementDayOverride(editingId, data);
    } else {
      await addStatementDayOverride(data);
    }
    setModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Geçersiz Kılmayı Sil", "Bu ekstre günü ayarını silmek istiyor musunuz?", [
      { text: "İptal", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: () => removeStatementDayOverride(id) },
    ]);
  };

  const selectedCard = creditCards.find((c) => c.id === form.cardId);
  const BG = theme.colors.elevation.level2;
  const VARIANT = theme.colors.onSurfaceVariant;

  const sortedOverrides = [...overrides].sort((a, b) => {
    if (a.cardId !== b.cardId) return a.cardId.localeCompare(b.cardId);
    return a.month.localeCompare(b.month);
  });

  return (
    <AppScreen style={S.screen}>
      {sortedOverrides.length === 0 ? (
        <View style={S.empty}>
          <Text style={[S.emptyText, { color: VARIANT }]}>
            Henüz ekstre günü ayarı eklenmedi.{"\n"}Varsayılan kart ekstre günleri kullanılıyor.
          </Text>
        </View>
      ) : (
        sortedOverrides.map((o, idx) => {
          const card = creditCards.find((c) => c.id === o.cardId);
          return (
            <View key={o.id}>
              {idx > 0 && <Divider />}
              <View style={[S.row, { backgroundColor: BG }]}>
                <View style={S.rowInfo}>
                  <Text style={[S.rowCard, { color: theme.colors.primary }]}>
                    💳 {card?.name ?? "Bilinmeyen Kart"}
                  </Text>
                  <Text style={[S.rowMonth, { color: theme.colors.onSurface }]}>
                    {dayjs(o.month + "-01").format("MMMM YYYY")} → {o.statementDay}. gün
                  </Text>
                  {o.note ? (
                    <Text style={[S.rowNote, { color: VARIANT }]}>{o.note}</Text>
                  ) : null}
                </View>
                <View style={S.rowActions}>
                  <TouchableOpacity style={S.actionBtn} onPress={() => openEdit(o)}>
                    <Text style={{ color: theme.colors.primary, fontSize: 16 }}>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={S.actionBtn} onPress={() => handleDelete(o.id)}>
                    <Text style={{ color: theme.colors.error, fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })
      )}

      <FAB icon="plus" style={[S.fab, { backgroundColor: theme.colors.primary }]} onPress={openAdd} />

      {/* ── Add / Edit Modal ── */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={S.overlay}>
          <ScrollView>
            <View style={[S.sheet, { backgroundColor: theme.colors.elevation.level3 }]}>
              <Text style={[S.sheetTitle, { color: theme.colors.onSurface }]}>
                {editingId ? "Ekstre Günü Düzenle" : "Ekstre Günü Ekle"}
              </Text>

              {/* Card picker */}
              <Text style={[S.label, { color: VARIANT }]}>Kart</Text>
              <TouchableOpacity
                style={[S.pickerBtn, { borderColor: theme.colors.outline }]}
                onPress={() => setCardPickerVisible(true)}
              >
                <Text style={[S.pickerVal, { color: theme.colors.onSurface }]}>
                  {selectedCard ? `💳 ${selectedCard.name}` : "Kart seçiniz..."}
                </Text>
              </TouchableOpacity>

              <TextInput
                label="Ay (YYYY-MM)"
                value={form.month}
                onChangeText={(v) => setForm((f) => ({ ...f, month: v }))}
                mode="outlined"
                style={S.input}
                keyboardType="numeric"
              />
              <TextInput
                label="Ekstre Günü"
                value={form.statementDay}
                onChangeText={(v) => setForm((f) => ({ ...f, statementDay: v }))}
                mode="outlined"
                style={S.input}
                keyboardType="numeric"
              />
              <TextInput
                label="Not (isteğe bağlı)"
                value={form.note}
                onChangeText={(v) => setForm((f) => ({ ...f, note: v }))}
                mode="outlined"
                style={S.input}
              />

              <View style={S.sheetActions}>
                <Button onPress={() => setModalVisible(false)}>İptal</Button>
                <Button mode="contained" onPress={handleSave}>Kaydet</Button>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ── Card picker modal ── */}
      <Modal visible={cardPickerVisible} transparent animationType="fade" onRequestClose={() => setCardPickerVisible(false)}>
        <TouchableOpacity style={S.overlay} activeOpacity={1} onPress={() => setCardPickerVisible(false)}>
          <View style={[S.cardSheet, { backgroundColor: theme.colors.elevation.level3 }]}>
            <Text style={[S.sheetTitle, { color: theme.colors.onSurface }]}>Kart Seç</Text>
            {creditCards.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[
                  S.cardOption,
                  c.id === form.cardId && { backgroundColor: theme.colors.primaryContainer },
                ]}
                onPress={() => {
                  setForm((f) => ({ ...f, cardId: c.id }));
                  setCardPickerVisible(false);
                }}
              >
                <Text style={{ color: c.id === form.cardId ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>
                  💳 {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </AppScreen>
  );
}

const S = StyleSheet.create({
  screen: { paddingBottom: 80 },
  empty: { paddingTop: 60, alignItems: "center", paddingHorizontal: 24 },
  emptyText: { textAlign: "center", fontSize: 14, lineHeight: 22 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  rowInfo: { flex: 1 },
  rowCard: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  rowMonth: { fontSize: 13 },
  rowNote: { fontSize: 11, marginTop: 2 },
  rowActions: { flexDirection: "row", gap: 8 },
  actionBtn: { padding: 4 },
  fab: { position: "absolute", bottom: 24, right: 16 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 4 },
  sheetTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 4, marginTop: 8 },
  pickerBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 4,
  },
  pickerVal: { fontSize: 14 },
  input: { marginBottom: 4 },
  sheetActions: { flexDirection: "row", justifyContent: "flex-end", gap: 12, marginTop: 16 },
  cardSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  cardOption: { paddingVertical: 12, paddingHorizontal: 8, borderRadius: 8 },
});
