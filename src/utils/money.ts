// Money helpers, the same rules as the backend:
// work in CENTS (whole numbers) so 0.1 + 0.2 problems can't happen.

// A positive amount with max 2 decimals, e.g. "10", "10.5", "10.50"
export const moneyPattern = /^\d+(\.\d{1,2})?$/;

// "60.50" -> 6050 cents. Empty or invalid text -> 0.
export const textToCents = (text: string): number => {
  const value = text.trim();
  if (!value || !moneyPattern.test(value)) return 0;
  return Math.round(Number(value) * 100);
};

// 6050 -> "60.50"
export const centsToText = (cents: number): string => (cents / 100).toFixed(2);

// Split cents equally, exactly like the backend's splitEqually:
// sort the user IDs, then the leftover cents go to the first people.
// Example: 1000 cents between 3 people -> 334, 333, 333
export const splitEquallyCents = (totalCents: number, userIds: string[]) => {
  const sortedIds = [...userIds].sort();
  const share = Math.floor(totalCents / sortedIds.length);
  const remainder = totalCents % sortedIds.length;

  return sortedIds.map((userId, index) => ({
    userId,
    cents: share + (index < remainder ? 1 : 0),
  }));
};
