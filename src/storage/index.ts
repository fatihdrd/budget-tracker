import AsyncStorage from "@react-native-async-storage/async-storage";
import { createStorage } from "./baseStorage";
import { STORAGE_KEYS } from "../constants";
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

export const expenseStorage = createStorage<Expense>(STORAGE_KEYS.EXPENSES);
export const cardStorage = createStorage<CreditCard>(STORAGE_KEYS.CREDIT_CARDS);
export const installmentStorage = createStorage<InstallmentPurchase>(
  STORAGE_KEYS.INSTALLMENT_PURCHASES
);
export const debtStorage = createStorage<Debt>(STORAGE_KEYS.DEBTS);
export const debtPaymentStorage = createStorage<DebtPayment>(STORAGE_KEYS.DEBT_PAYMENTS);
export const cardPaymentStorage = createStorage<CardPayment>(STORAGE_KEYS.CARD_PAYMENTS);
export const openingDebtStorage = createStorage<CardStatementOpeningDebt>(STORAGE_KEYS.OPENING_DEBTS);
export const statementDayOverrideStorage = createStorage<CardStatementDayOverride>(
  STORAGE_KEYS.CARD_STATEMENT_DAY_OVERRIDES
);

export const settingsStorage = {
  getGlobalDailyLimit: async (): Promise<number> => {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.GLOBAL_DAILY_LIMIT);
    return raw ? parseFloat(raw) : 0;
  },
  setGlobalDailyLimit: async (amount: number): Promise<void> => {
    await AsyncStorage.setItem(STORAGE_KEYS.GLOBAL_DAILY_LIMIT, String(amount));
  },
};

const BUDGET_KEY = STORAGE_KEYS.DAILY_BUDGETS;

export const budgetStorage = {
  getAll: async (): Promise<DailyBudget[]> => {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DailyBudget[];
  },
  getByDate: async (date: string): Promise<DailyBudget | undefined> => {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    if (!raw) return undefined;
    const all = JSON.parse(raw) as DailyBudget[];
    return all.find((b) => b.date === date);
  },
  set: async (budget: DailyBudget): Promise<DailyBudget> => {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    const all: DailyBudget[] = raw ? JSON.parse(raw) : [];
    const index = all.findIndex((b) => b.date === budget.date);
    if (index >= 0) {
      all[index] = budget;
    } else {
      all.push(budget);
    }
    await AsyncStorage.setItem(BUDGET_KEY, JSON.stringify(all));
    return budget;
  },
  remove: async (date: string): Promise<void> => {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    if (!raw) return;
    const all = (JSON.parse(raw) as DailyBudget[]).filter(
      (b) => b.date !== date
    );
    await AsyncStorage.setItem(BUDGET_KEY, JSON.stringify(all));
  },
};
