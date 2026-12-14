import type { MemberBalance } from "../services/group.service";

// One suggested payment: "from" should pay "to" this amount
export interface SuggestedPayment {
  from: { id: string; name: string };
  to: { id: string; name: string };
  amount: number; // in dollars, e.g. 100.5
}

/**
 * Turn balances into a short list of "who pays whom".
 *
 *   negative balance -> this person owes money (a "debtor")
 *   positive balance -> this person gets money back (a "creditor")
 *
 * Idea (greedy): always match the person who owes the MOST
 * with the person who is owed the MOST, pay as much as possible, repeat.
 *
 * Example: Sita -100, Hari -50, Ram +150
 *   Sita pays Ram 100  -> Sita 0, Ram +50
 *   Hari pays Ram 50   -> Hari 0, Ram 0   (done: 2 payments)
 *
 * We work in CENTS (whole numbers) so there are no rounding errors,
 * the same money rule as the backend.
 */
export const suggestPayments = (balances: MemberBalance[]): SuggestedPayment[] => {
  const toCents = (value: string) => Math.round(Number(value) * 100);

  // People who owe money (we store how much they owe as a positive number)
  const debtors = balances
    .filter((member) => toCents(member.balance) < 0)
    .map((member) => ({ user: member.user, cents: -toCents(member.balance) }));

  // People who get money back
  const creditors = balances
    .filter((member) => toCents(member.balance) > 0)
    .map((member) => ({ user: member.user, cents: toCents(member.balance) }));

  // Biggest amounts first
  debtors.sort((a, b) => b.cents - a.cents);
  creditors.sort((a, b) => b.cents - a.cents);

  const payments: SuggestedPayment[] = [];
  let d = 0; // index in debtors
  let c = 0; // index in creditors

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];

    // Pay as much as possible: the smaller of the two amounts
    const cents = Math.min(debtor.cents, creditor.cents);

    payments.push({
      from: { id: debtor.user.id, name: debtor.user.name },
      to: { id: creditor.user.id, name: creditor.user.name },
      amount: cents / 100,
    });

    debtor.cents -= cents;
    creditor.cents -= cents;

    // Move on when someone is fully settled
    if (debtor.cents === 0) d++;
    if (creditor.cents === 0) c++;
  }

  return payments;
};
