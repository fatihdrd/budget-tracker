import dayjs from "dayjs";
import type {
  Expense,
  CreditCard,
  InstallmentPurchase,
  Debt,
  DailyBudget,
  InstallmentViewModel,
  CardPayment,
  CardStatementOpeningDebt,
  CardStatementDayOverride,
} from "../types";

export function getStatementDayForMonth(
  cardId: string,
  month: string,
  overrides: CardStatementDayOverride[],
  defaultStatementDay: number
): number {
  const override = overrides.find((o) => o.cardId === cardId && o.month === month);
  return override?.statementDay ?? defaultStatementDay;
}

export function getStatementMonthForDate(
  date: string,
  card: CreditCard,
  overrides: CardStatementDayOverride[] = []
): string {
  const d = dayjs(date);
  const calMonth = d.format("YYYY-MM");
  const statDay = getStatementDayForMonth(card.id, calMonth, overrides, card.statementDay);
  if (d.date() <= statDay) {
    return calMonth;
  }
  return d.add(1, "month").format("YYYY-MM");
}

export function getTodayExpensesTotal(expenses: Expense[], date?: string): number {
  const d = date ?? dayjs().format("YYYY-MM-DD");
  return expenses
    .filter((e) => e.date === d)
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getTodayInstallmentsMonthlyTotal(
  installments: InstallmentPurchase[],
  date?: string
): number {
  const d = date ?? dayjs().format("YYYY-MM-DD");
  return installments
    .filter((i) => i.purchaseDate === d)
    .reduce((sum, i) => sum + i.monthlyAmount, 0);
}

export function getDailySpendTotal(
  expenses: Expense[],
  installments: InstallmentPurchase[],
  date?: string
): number {
  return getTodayExpensesTotal(expenses, date) + getTodayInstallmentsMonthlyTotal(installments, date);
}

export function getDailyLimit(dailyBudgets: DailyBudget[], date?: string): number {
  const d = date ?? dayjs().format("YYYY-MM-DD");
  const budget = dailyBudgets.find((b) => b.date === d);
  return budget?.limitAmount ?? 0;
}

export function getDailyRemainingLimit(
  expenses: Expense[],
  dailyBudgets: DailyBudget[],
  installments?: InstallmentPurchase[],
  date?: string
): number {
  const d = date ?? dayjs().format("YYYY-MM-DD");
  const budget = dailyBudgets.find((b) => b.date === d);
  if (!budget) return 0;
  const total = getDailySpendTotal(expenses, installments ?? [], d);
  return budget.limitAmount - total;
}

export function getCardAvailableLimit(
  card: CreditCard,
  installments: InstallmentPurchase[],
  expenses: Expense[],
  cardPayments?: CardPayment[],
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): number {
  const today = dayjs().format("YYYY-MM-DD");
  const currentStatementMonth = getStatementMonthForDate(today, card, overrides);

  // Current period: opening debt carried into this period + installments + direct expenses for this month
  const currentPeriodDebt = getCardStatementDebtRaw(
    installments,
    expenses,
    card,
    currentStatementMonth,
    openingDebts,
    overrides
  );

  // Past opening debts (statement months OTHER than the current one).
  // The current month's opening debt is already counted inside currentPeriodDebt via
  // getCardStatementDebtRaw, so excluding it here prevents double-counting.
  const pastOpeningDebts = (openingDebts ?? [])
    .filter((d) => d.cardId === card.id && d.statementMonth !== currentStatementMonth)
    .reduce((sum, d) => sum + d.amount, 0);

  // Past months with tracked charges but NO user-entered opening debt.
  // When the statement month advances, expenses/installments from the previous period
  // would otherwise "disappear" from the limit calculation until the user manually
  // enters an opening debt. This fills that gap automatically.
  const coveredPastMonths = new Set(
    (openingDebts ?? [])
      .filter((d) => d.cardId === card.id && d.statementMonth !== currentStatementMonth)
      .map((d) => d.statementMonth)
  );
  const pastMonthsWithActivity = new Set<string>();
  expenses
    .filter((e) => e.cardId === card.id && e.paymentType === "credit_card")
    .forEach((e) => {
      const m = getStatementMonthForDate(e.date, card, overrides);
      if (m < currentStatementMonth) pastMonthsWithActivity.add(m);
    });
  installments
    .filter((i) => i.cardId === card.id)
    .forEach((i) => {
      const total = i.installmentCount ?? i.remainingInstallmentCount;
      for (let k = 0; k < total; k++) {
        const m = dayjs(i.firstStatementMonth + "-01").add(k, "month").format("YYYY-MM");
        if (m < currentStatementMonth) pastMonthsWithActivity.add(m);
      }
    });
  const uncoveredPastCharges = Array.from(pastMonthsWithActivity)
    .filter((m) => !coveredPastMonths.has(m))
    .reduce((sum, m) => {
      const instAmt = getInstallmentsForMonth(installments, m)
        .filter((i) => i.cardId === card.id)
        .reduce((s, i) => s + i.monthlyAmount, 0);
      const expAmt = expenses
        .filter(
          (e) =>
            e.cardId === card.id &&
            e.paymentType === "credit_card" &&
            getStatementMonthForDate(e.date, card, overrides) === m
        )
        .reduce((s, e) => s + e.amount, 0);
      return sum + instAmt + expAmt;
    }, 0);

  // Future installment obligations: months AFTER the current statement month.
  // The current month's installment is already inside currentPeriodDebt, so we add
  // only the remaining future months so the full purchase amount blocks the limit.
  const currentMonthDate = dayjs(currentStatementMonth + "-01");
  const futureInstallments = installments
    .filter((i) => i.cardId === card.id)
    .reduce((sum, i) => {
      const firstDate = dayjs(i.firstStatementMonth + "-01");
      const monthsElapsed = currentMonthDate.diff(firstDate, "month");
      const totalInstallments = i.installmentCount ?? i.remainingInstallmentCount;
      // Months remaining strictly AFTER the current statement month
      const monthsAfterCurrent =
        monthsElapsed < 0
          ? totalInstallments          // installment not yet started — all months are future
          : Math.max(0, totalInstallments - monthsElapsed - 1);
      return sum + monthsAfterCurrent * i.monthlyAmount;
    }, 0);

  const totalPaid = (cardPayments ?? [])
    .filter((p) => p.cardId === card.id)
    .reduce((sum, p) => sum + p.amount, 0);

  const used = currentPeriodDebt + pastOpeningDebts + uncoveredPastCharges + futureInstallments - totalPaid;
  return Math.min(card.limit, Math.max(0, card.limit - used));
}

export function getInstallmentCurrentIndex(
  installment: InstallmentPurchase
): number {
  const currentMonth = dayjs().format("YYYY-MM");
  const firstMonth = installment.firstStatementMonth;
  const elapsed = dayjs(currentMonth + "-01").diff(
    dayjs(firstMonth + "-01"),
    "month"
  );
  return Math.max(0, elapsed) + 1;
}

export function getMonthlyExpenseTotal(
  expenses: Expense[],
  month?: string
): number {
  const targetMonth = month ?? dayjs().format("YYYY-MM");
  return expenses
    .filter((e) => e.date.startsWith(targetMonth))
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getInstallmentsForMonth(
  installments: InstallmentPurchase[],
  month?: string
): InstallmentPurchase[] {
  const targetMonth = month ?? dayjs().format("YYYY-MM");
  const targetDate = dayjs(targetMonth + "-01");

  return installments.filter((inst) => {
    const firstMonth = dayjs(inst.firstStatementMonth + "-01");
    const monthsElapsed = targetDate.diff(firstMonth, "month");
    if (monthsElapsed < 0) return false;
    const totalInstallments =
      inst.installmentCount ?? inst.remainingInstallmentCount;
    if (monthsElapsed >= totalInstallments) return false;
    return true;
  });
}

export function getInstallmentViewModelsForMonth(
  installments: InstallmentPurchase[],
  cards: CreditCard[],
  month?: string
): InstallmentViewModel[] {
  const targetMonth = month ?? dayjs().format("YYYY-MM");
  const targetDate = dayjs(targetMonth + "-01");

  return getInstallmentsForMonth(installments, targetMonth).map((inst) => {
    const firstMonth = dayjs(inst.firstStatementMonth + "-01");
    const installmentNumber = targetDate.diff(firstMonth, "month") + 1;
    const totalInstallments =
      inst.installmentCount ?? inst.remainingInstallmentCount;
    const remainingAfterThisMonth =
      inst.monthlyAmount * (totalInstallments - installmentNumber);
    const card = cards.find((c) => c.id === inst.cardId);
    return {
      installment: inst,
      cardName: card?.name ?? "Bilinmeyen Kart",
      installmentNumber,
      totalInstallments,
      remainingAfterThisMonth,
    };
  });
}

export function getMonthlyInstallmentTotal(
  installments: InstallmentPurchase[],
  month?: string
): number {
  return getInstallmentsForMonth(installments, month).reduce(
    (sum, i) => sum + i.monthlyAmount,
    0
  );
}

export function getCardStatementDebtForMonth(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  card: CreditCard,
  month?: string
): number {
  return getCardStatementTotalByMonth(installments, expenses, card, month);
}

export function getAllCardsStatementDebtForMonth(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  cards: CreditCard[],
  month?: string,
  cardPayments?: CardPayment[],
  openingDebts?: CardStatementOpeningDebt[]
): number {
  return getMonthlyCardStatementTotal(
    installments,
    expenses,
    cards,
    month,
    cardPayments,
    openingDebts
  );
}

export function getCardStatementTotalByMonth(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  card: CreditCard,
  month?: string,
  cardPayments?: CardPayment[],
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): number {
  const targetMonth = month ?? dayjs().format("YYYY-MM");

  const installmentTotal = getInstallmentsForMonth(installments, targetMonth)
    .filter((i) => i.cardId === card.id)
    .reduce((sum, i) => sum + i.monthlyAmount, 0);

  const directExpenseTotal = expenses
    .filter(
      (e) =>
        e.cardId === card.id &&
        e.paymentType === "credit_card" &&
        getStatementMonthForDate(e.date, card, overrides) === targetMonth
    )
    .reduce((sum, e) => sum + e.amount, 0);

  const paymentsThisMonth = (cardPayments ?? [])
    .filter((p) => p.cardId === card.id && p.paymentDate.startsWith(targetMonth))
    .reduce((sum, p) => sum + p.amount, 0);

  const openingDebtThisMonth = (openingDebts ?? [])
    .filter((d) => d.cardId === card.id && d.statementMonth === targetMonth)
    .reduce((sum, d) => sum + d.amount, 0);

  return Math.max(
    0,
    openingDebtThisMonth + installmentTotal + directExpenseTotal - paymentsThisMonth
  );
}

export function getMonthlyCardStatementTotal(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  cards: CreditCard[],
  month?: string,
  cardPayments?: CardPayment[],
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): number {
  return cards.reduce((total, card) => {
    return (
      total +
      getCardStatementTotalByMonth(
        installments,
        expenses,
        card,
        month,
        cardPayments,
        openingDebts,
        overrides
      )
    );
  }, 0);
}

export function getMonthlyDebtPaymentTotal(
  debts: Debt[],
  month?: string
): number {
  const targetMonth = month ?? dayjs().format("YYYY-MM");
  const targetDate = dayjs(targetMonth + "-01");

  return debts.reduce((total, debt) => {
    if (debt.isCompleted) return total;

    const firstPayment = dayjs(debt.firstPaymentDate).startOf("month");
    const elapsedSinceFirst = targetDate.diff(firstPayment, "month");
    if (elapsedSinceFirst < 0) return total;

    // originalMonthCount is the authoritative total schedule length.
    // Fallback: reconstruct only for legacy records that were never migrated
    // (no payments ever made → remainingMonthCount still equals original total).
    const todayElapsed = dayjs().startOf("month").diff(firstPayment, "month");
    const schedule = debt.originalMonthCount ?? (todayElapsed + debt.remainingMonthCount);
    if (elapsedSinceFirst >= schedule) return total;

    return total + debt.monthlyPayment;
  }, 0);
}

export function getTotalMonthlyLoad(
  expenses: Expense[],
  installments: InstallmentPurchase[],
  debts: Debt[],
  cards: CreditCard[],
  month?: string,
  cardPayments?: CardPayment[],
  openingDebts?: CardStatementOpeningDebt[]
): number {
  const cardTotal = getMonthlyCardStatementTotal(
    installments,
    expenses,
    cards,
    month,
    cardPayments,
    openingDebts
  );
  const debtTotal = getMonthlyDebtPaymentTotal(debts, month);
  return cardTotal + debtTotal;
}

export function getPaymentMonthForStatementMonth(statementMonth: string): string {
  return dayjs(statementMonth + "-01").add(1, "month").format("YYYY-MM");
}

export function getCardStatementDebtRaw(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  card: CreditCard,
  month?: string,
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): number {
  const targetMonth = month ?? dayjs().format("YYYY-MM");

  const installmentTotal = getInstallmentsForMonth(installments, targetMonth)
    .filter((i) => i.cardId === card.id)
    .reduce((sum, i) => sum + i.monthlyAmount, 0);

  const directExpenseTotal = expenses
    .filter(
      (e) =>
        e.cardId === card.id &&
        e.paymentType === "credit_card" &&
        getStatementMonthForDate(e.date, card, overrides) === targetMonth
    )
    .reduce((sum, e) => sum + e.amount, 0);

  const openingDebtThisMonth = (openingDebts ?? [])
    .filter((d) => d.cardId === card.id && d.statementMonth === targetMonth)
    .reduce((sum, d) => sum + d.amount, 0);

  return openingDebtThisMonth + installmentTotal + directExpenseTotal;
}

export function getCardPaymentsDueForMonth(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  cards: CreditCard[],
  paymentMonth: string,
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): { card: CreditCard; statementMonth: string; amount: number }[] {
  const statementMonth = dayjs(paymentMonth + "-01")
    .subtract(1, "month")
    .format("YYYY-MM");
  return cards.map((card) => ({
    card,
    statementMonth,
    amount: getCardStatementDebtRaw(installments, expenses, card, statementMonth, openingDebts, overrides),
  }));
}

export function getTotalPaymentsDueForMonth(
  installments: InstallmentPurchase[],
  expenses: Expense[],
  debts: Debt[],
  cards: CreditCard[],
  paymentMonth: string,
  openingDebts?: CardStatementOpeningDebt[],
  overrides: CardStatementDayOverride[] = []
): number {
  const cardTotal = getCardPaymentsDueForMonth(
    installments,
    expenses,
    cards,
    paymentMonth,
    openingDebts,
    overrides
  ).reduce((sum, c) => sum + c.amount, 0);
  const debtTotal = getMonthlyDebtPaymentTotal(debts, paymentMonth);
  return cardTotal + debtTotal;
}

export function computeFirstStatementMonth(
  purchaseDate: string,
  card: CreditCard,
  mode: InstallmentPurchase["firstStatementMode"],
  overrides: CardStatementDayOverride[] = []
): string {
  const purchase = dayjs(purchaseDate);
  const purchaseDay = purchase.date();
  const calMonth = purchase.format("YYYY-MM");

  if (mode === "current_statement") {
    return calMonth;
  }
  if (mode === "next_statement") {
    return purchase.add(1, "month").format("YYYY-MM");
  }
  if (mode === "auto_by_statement_day") {
    const statDay = getStatementDayForMonth(card.id, calMonth, overrides, card.statementDay);
    if (purchaseDay <= statDay) {
      return calMonth;
    } else {
      return purchase.add(1, "month").format("YYYY-MM");
    }
  }
  return calMonth;
}
