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

// Split cents in proportion to WEIGHTS — used for percentages and shares.
// Weights must be whole numbers, e.g. 50% -> 5000 (textToCents("50")), 2 shares -> 200.
//
// Example: 10000 cents ($100) with shares 1 : 1 : 1 -> 3334, 3333, 3333
//   1. Everyone gets the rounded-DOWN part: 3333, 3333, 3333 (= 9999)
//   2. The 1 leftover cent goes to whoever lost the most in rounding down
//      (ties: sorted user ID, same order as the backend)
// So the parts ALWAYS add up exactly to the total.
export const splitByWeightsCents = (
  totalCents: number,
  weights: { userId: string; weight: number }[]
) => {
  const people = weights
    .filter((person) => person.weight > 0)
    .sort((a, b) => (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0));

  const weightSum = people.reduce((sum, person) => sum + person.weight, 0);
  if (weightSum === 0) return [];

  // BigInt = exact whole-number maths. totalCents * weight can be bigger than
  // the largest number JavaScript can store exactly (about 9 thousand trillion).
  const total = BigInt(totalCents);
  const sum = BigInt(weightSum);

  const parts = people.map((person) => {
    const product = total * BigInt(person.weight);
    return {
      userId: person.userId,
      cents: Number(product / sum), // rounded down
      lost: product % sum,          // how much was cut off by rounding down
    };
  });

  // Hand out the leftover cents, biggest "lost" first.
  // sort() keeps the user-ID order for ties.
  let leftover = totalCents - parts.reduce((total, part) => total + part.cents, 0);
  const byLost = [...parts].sort((a, b) => (a.lost === b.lost ? 0 : a.lost > b.lost ? -1 : 1));

  for (const part of byLost) {
    if (leftover === 0) break;
    part.cents += 1;
    leftover -= 1;
  }

  return parts.map(({ userId, cents }) => ({ userId, cents }));
};
