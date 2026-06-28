import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router } from "expo-router";
import { AppScreen, FormTextInput, PrimaryButton } from "../../src/components";
import { useAppStore } from "../../src/stores/useAppStore";

const schema = z.object({
  name: z.string().min(1, "Kart adı zorunlu"),
  limit: z.string().refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, "Geçerli limit girin"),
  statementDay: z.string().refine(
    (v) => {
      const n = parseInt(v);
      return !isNaN(n) && n >= 1 && n <= 31;
    },
    "1-31 arası gün girin"
  ),
  dueDay: z.string().refine(
    (v) => {
      const n = parseInt(v);
      return !isNaN(n) && n >= 1 && n <= 31;
    },
    "1-31 arası gün girin"
  ),
});

type FormData = z.infer<typeof schema>;

export default function AddCardScreen() {
  const addCreditCard = useAppStore((s) => s.addCreditCard);
  const { control, handleSubmit } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    await addCreditCard({
      name: data.name,
      limit: parseFloat(data.limit),
      statementDay: parseInt(data.statementDay),
      dueDay: parseInt(data.dueDay),
    });
    router.back();
  };

  return (
    <AppScreen>
      <FormTextInput control={control} name="name" label="Kart Adı" />
      <FormTextInput
        control={control}
        name="limit"
        label="Kart Limiti (₺)"
        keyboardType="decimal-pad"
      />
      <FormTextInput
        control={control}
        name="statementDay"
        label="Hesap Kesim Günü (1-31)"
        keyboardType="numeric"
      />
      <FormTextInput
        control={control}
        name="dueDay"
        label="Son Ödeme Günü (1-31)"
        keyboardType="numeric"
      />
      <PrimaryButton label="Kartı Kaydet" onPress={handleSubmit(onSubmit)} />
    </AppScreen>
  );
}
