import { create } from "zustand";
import type {
  Expense,
  CreditCard,
  InstallmentPurchase,
  Debt,
  DailyBudget,
  DebtPayment,
  CardPayment,
  CardStatementOpeningDebt,
  CardStatementDayOverride,
} from "../types";
import {
  expenseStorage,
  cardStorage,
  installmentStorage,
  debtStorage,
  debtPaymentStorage,
  cardPaymentStorage,
  openingDebtStorage,
  budgetStorage,
  settingsStorage,
  statementDayOverrideStorage,
} from "../storage";
import { generateId } from "../utils/id";
import dayjs from "dayjs";

interface AppState {
  expenses: Expense[];
  creditCards: CreditCard[];
  installmentPurchases: InstallmentPurchase[];
  debts: Debt[];
  debtPayments: DebtPayment[];
  cardPayments: CardPayment[];
  openingDebts: CardStatementOpeningDebt[];
  cardStatementDayOverrides: CardStatementDayOverride[];
  dailyBudgets: DailyBudget[];
  globalDailyLimit: number;
  isLoading: boolean;

  loadAllData: () => Promise<void>;
  setGlobalDailyLimit: (amount: number) => Promise<void>;

  addExpense: (data: Omit<Expense, "id">) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;

  addCreditCard: (data: Omit<CreditCard, "id" | "createdAt">) => Promise<void>;
  removeCreditCard: (id: string) => Promise<void>;

  addInstallmentPurchase: (
    data: Omit<InstallmentPurchase, "id" | "createdAt">
  ) => Promise<void>;
  removeInstallmentPurchase: (id: string) => Promise<void>;

  addDebt: (data: Omit<Debt, "id" | "createdAt">) => Promise<void>;
  removeDebt: (id: string) => Promise<void>;
  markDebtPaymentAsPaid: (debtId: string) => Promise<void>;
  removeDebtPayment: (paymentId: string) => Promise<void>;

  addCardPayment: (data: Omit<CardPayment, "id" | "createdAt">) => Promise<void>;
  removeCardPayment: (id: string) => Promise<void>;

  addOpeningDebt: (data: Omit<CardStatementOpeningDebt, "id" | "createdAt">) => Promise<void>;
  updateOpeningDebt: (id: string, data: Partial<Omit<CardStatementOpeningDebt, "id" | "createdAt">>) => Promise<void>;
  removeOpeningDebt: (id: string) => Promise<void>;

  addStatementDayOverride: (data: Omit<CardStatementDayOverride, "id" | "createdAt">) => Promise<void>;
  updateStatementDayOverride: (id: string, data: Partial<Omit<CardStatementDayOverride, "id" | "createdAt">>) => Promise<void>;
  removeStatementDayOverride: (id: string) => Promise<void>;

  setDailyBudget: (date: string, limitAmount: number) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  expenses: [],
  creditCards: [],
  installmentPurchases: [],
  debts: [],
  debtPayments: [],
  cardPayments: [],
  openingDebts: [],
  cardStatementDayOverrides: [],
  dailyBudgets: [],
  globalDailyLimit: 0,
  isLoading: false,

  loadAllData: async () => {
    set({ isLoading: true });
    const [expenses, creditCards, installmentPurchases, debts, debtPayments, cardPayments, openingDebts, cardStatementDayOverrides, dailyBudgets, globalDailyLimit] =
      await Promise.all([
        expenseStorage.getAll(),
        cardStorage.getAll(),
        installmentStorage.getAll(),
        debtStorage.getAll(),
        debtPaymentStorage.getAll(),
        cardPaymentStorage.getAll(),
        openingDebtStorage.getAll(),
        statementDayOverrideStorage.getAll(),
        budgetStorage.getAll(),
        settingsStorage.getGlobalDailyLimit(),
      ]);
    set({ expenses, creditCards, installmentPurchases, debts, debtPayments, cardPayments, openingDebts, cardStatementDayOverrides, dailyBudgets, globalDailyLimit, isLoading: false });
  },

  setGlobalDailyLimit: async (amount) => {
    await settingsStorage.setGlobalDailyLimit(amount);
    set({ globalDailyLimit: amount });
  },

  addExpense: async (data) => {
    const item: Expense = { id: generateId(), ...data };
    await expenseStorage.create(item);
    set((s) => ({ expenses: [...s.expenses, item] }));
  },

  removeExpense: async (id) => {
    await expenseStorage.remove(id);
    set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) }));
  },

  addCreditCard: async (data) => {
    const item: CreditCard = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
    };
    await cardStorage.create(item);
    set((s) => ({ creditCards: [...s.creditCards, item] }));
  },

  removeCreditCard: async (id) => {
    await cardStorage.remove(id);
    set((s) => ({ creditCards: s.creditCards.filter((c) => c.id !== id) }));
  },

  addInstallmentPurchase: async (data) => {
    const item: InstallmentPurchase = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
    };
    await installmentStorage.create(item);
    set((s) => ({
      installmentPurchases: [...s.installmentPurchases, item],
    }));
  },

  removeInstallmentPurchase: async (id) => {
    await installmentStorage.remove(id);
    set((s) => ({
      installmentPurchases: s.installmentPurchases.filter((i) => i.id !== id),
    }));
  },

  addDebt: async (data) => {
    const item: Debt = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
      originalMonthCount: data.originalMonthCount ?? data.remainingMonthCount,
    };
    await debtStorage.create(item);
    set((s) => ({ debts: [...s.debts, item] }));
  },

  removeDebt: async (id) => {
    await debtStorage.remove(id);
    set((s) => ({ debts: s.debts.filter((d) => d.id !== id) }));
  },

  markDebtPaymentAsPaid: async (debtId) => {
    const { debts } = get();
    const debt = debts.find((d) => d.id === debtId);
    if (!debt || debt.isCompleted) return;

    const payment: DebtPayment = {
      id: generateId(),
      debtId,
      amount: debt.monthlyPayment,
      paymentDate: dayjs().format("YYYY-MM-DD"),
      createdAt: dayjs().toISOString(),
    };
    await debtPaymentStorage.create(payment);

    // Freeze originalMonthCount before decrementing (migrates old records on first paid tap)
    const originalMonthCount = debt.originalMonthCount ?? debt.remainingMonthCount;
    const newRemaining = debt.remainingMonthCount - 1;
    const updatedDebt: Debt = {
      ...debt,
      originalMonthCount,
      remainingMonthCount: Math.max(0, newRemaining),
      isCompleted: newRemaining <= 0,
    };
    await debtStorage.update(debtId, {
      originalMonthCount,
      remainingMonthCount: updatedDebt.remainingMonthCount,
      isCompleted: updatedDebt.isCompleted,
    });

    set((s) => ({
      debtPayments: [...s.debtPayments, payment],
      debts: s.debts.map((d) => (d.id === debtId ? updatedDebt : d)),
    }));
  },

  removeDebtPayment: async (paymentId) => {
    const { debtPayments, debts } = get();
    const payment = debtPayments.find((p) => p.id === paymentId);
    if (!payment) return;
    await debtPaymentStorage.remove(paymentId);
    const debt = debts.find((d) => d.id === payment.debtId);
    if (debt) {
      const updatedDebt: Debt = {
        ...debt,
        remainingMonthCount: debt.remainingMonthCount + 1,
        isCompleted: false,
      };
      await debtStorage.update(debt.id, {
        remainingMonthCount: updatedDebt.remainingMonthCount,
        isCompleted: false,
      });
      set((s) => ({
        debtPayments: s.debtPayments.filter((p) => p.id !== paymentId),
        debts: s.debts.map((d) => (d.id === debt.id ? updatedDebt : d)),
      }));
    } else {
      set((s) => ({ debtPayments: s.debtPayments.filter((p) => p.id !== paymentId) }));
    }
  },

  addCardPayment: async (data) => {
    const item: CardPayment = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
    };
    await cardPaymentStorage.create(item);
    set((s) => ({ cardPayments: [...s.cardPayments, item] }));
  },

  removeCardPayment: async (id) => {
    await cardPaymentStorage.remove(id);
    set((s) => ({ cardPayments: s.cardPayments.filter((p) => p.id !== id) }));
  },

  addOpeningDebt: async (data) => {
    const item: CardStatementOpeningDebt = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
    };
    await openingDebtStorage.create(item);
    set((s) => ({ openingDebts: [...s.openingDebts, item] }));
  },

  updateOpeningDebt: async (id, data) => {
    await openingDebtStorage.update(id, data);
    set((s) => ({
      openingDebts: s.openingDebts.map((d) => (d.id === id ? { ...d, ...data } : d)),
    }));
  },

  removeOpeningDebt: async (id) => {
    await openingDebtStorage.remove(id);
    set((s) => ({ openingDebts: s.openingDebts.filter((d) => d.id !== id) }));
  },

  addStatementDayOverride: async (data) => {
    const item: CardStatementDayOverride = {
      id: generateId(),
      createdAt: dayjs().toISOString(),
      ...data,
    };
    await statementDayOverrideStorage.create(item);
    set((s) => ({ cardStatementDayOverrides: [...s.cardStatementDayOverrides, item] }));
  },

  updateStatementDayOverride: async (id, data) => {
    await statementDayOverrideStorage.update(id, data);
    set((s) => ({
      cardStatementDayOverrides: s.cardStatementDayOverrides.map((o) =>
        o.id === id ? { ...o, ...data } : o
      ),
    }));
  },

  removeStatementDayOverride: async (id) => {
    await statementDayOverrideStorage.remove(id);
    set((s) => ({
      cardStatementDayOverrides: s.cardStatementDayOverrides.filter((o) => o.id !== id),
    }));
  },

  setDailyBudget: async (date, limitAmount) => {
    const budget: DailyBudget = { date, limitAmount };
    await budgetStorage.set(budget);
    set((s) => {
      const existing = s.dailyBudgets.findIndex((b) => b.date === date);
      if (existing >= 0) {
        const updated = [...s.dailyBudgets];
        updated[existing] = budget;
        return { dailyBudgets: updated };
      }
      return { dailyBudgets: [...s.dailyBudgets, budget] };
    });
  },
}));
