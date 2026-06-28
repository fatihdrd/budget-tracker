export type PaymentType = "cash" | "credit_card";

export type FirstStatementMode =
  | "auto_by_statement_day"
  | "current_statement"
  | "next_statement"
  | "existing";

export interface Expense {
  id: string;
  amount: number;
  category: string;
  note?: string;
  date: string;
  paymentType: PaymentType;
  cardId?: string;
}

export interface CreditCard {
  id: string;
  name: string;
  limit: number;
  statementDay: number;
  dueDay: number;
  createdAt: string;
}

export interface InstallmentPurchase {
  id: string;
  cardId: string;
  totalAmount?: number;
  monthlyAmount: number;
  installmentCount?: number;
  remainingInstallmentCount: number;
  paidInstallmentCount?: number;
  category: string;
  note?: string;
  purchaseDate?: string;
  firstStatementMonth: string;
  firstStatementMode: FirstStatementMode;
  createdAt: string;
}

export interface Debt {
  id: string;
  name: string;
  totalDebt?: number;
  monthlyPayment: number;
  originalMonthCount: number;
  remainingMonthCount: number;
  firstPaymentDate: string;
  note?: string;
  isCompleted?: boolean;
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  paymentDate: string;
  createdAt: string;
}

export interface CardStatementOpeningDebt {
  id: string;
  cardId: string;
  statementMonth: string;
  amount: number;
  note?: string;
  createdAt: string;
}

export interface CardPayment {
  id: string;
  cardId: string;
  amount: number;
  paymentDate: string;
  note?: string;
  createdAt: string;
}

export interface CardStatementDayOverride {
  id: string;
  cardId: string;
  month: string; // YYYY-MM
  statementDay: number;
  note?: string;
  createdAt: string;
}

export interface DailyBudget {
  date: string;
  limitAmount: number;
}

export interface InstallmentViewModel {
  installment: InstallmentPurchase;
  cardName: string;
  installmentNumber: number;
  totalInstallments: number;
  remainingAfterThisMonth: number;
}
