import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import {
  fetchExpense,
  fetchGroupMembers,
  updateExpense,
  type GroupExpense,
} from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";
import { centsToText, moneyPattern, splitEquallyCents, textToCents } from "../utils/money";
import { CATEGORIES, todayDateText } from "../utils/expenseDisplay";

type Person = { id: string; name: string };

// Edit Expense page  ->  /expenses/:expenseId/edit
function EditExpense() {
  const { expenseId } = useParams<{ expenseId: string }>();
  const navigate = useNavigate();

  const [expense, setExpense] = useState<GroupExpense | null>(null); // the original expense
  const [people, setPeople] = useState<Person[]>([]);                // who can be in the split
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Form fields
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");             // "2026-12-12"
  const [category, setCategory] = useState("other");
  const [splitMethod, setSplitMethod] = useState<"equal" | "custom">("equal");
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({}); // { userId: "60.00" }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load the expense and fill the form with its current values
  useEffect(() => {
    let active = true;

    const loadExpense = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        if (!expenseId) {
          throw new Error("Expense ID is missing.");
        }

        const [expenseData, userId] = await Promise.all([
          fetchExpense(expenseId, token), // GET /api/expenses/:expenseId
          fetchCurrentUserId(token),      // GET /api/profile
        ]);

        // Group members, so a custom split can include people who weren't in it before.
        // If this fails, we still have the people already in the expense.
        const members = await fetchGroupMembers(expenseData.groupId, token).catch(() => []);

        if (!active) return;

        // People = current members + anyone already in the split (even if they left the group)
        const peopleMap = new Map<string, string>();
        members.forEach((member) => peopleMap.set(member.user.id, member.user.name));
        expenseData.splits.forEach((split) => peopleMap.set(split.user.id, split.user.name));

        // Fill the custom boxes with each person's current share
        const currentAmounts: Record<string, string> = {};
        expenseData.splits.forEach((split) => {
          currentAmounts[split.user.id] = Number(split.amount).toFixed(2);
        });

        // Was this expense split equally? Recalculate the equal split and compare.
        const totalCents = textToCents(Number(expenseData.amount).toFixed(2));
        const equalShares = splitEquallyCents(
          totalCents,
          expenseData.splits.map((split) => split.user.id)
        );
        const wasEqual = equalShares.every(
          ({ userId, cents }) => textToCents(currentAmounts[userId] ?? "") === cents
        );

        setExpense(expenseData);
        setCurrentUserId(userId);
        setPeople([...peopleMap].map(([id, name]) => ({ id, name })));
        setDescription(expenseData.description);
        setAmount(Number(expenseData.amount).toFixed(2)); // "212.00"
        setDate(expenseData.spentAt.slice(0, 10));         // "2026-12-12T12:00:00.000Z" -> "2026-12-12"
        setCategory(expenseData.category);
        setCustomAmounts(currentAmounts);
        setSplitMethod(wasEqual ? "equal" : "custom"); // open in the mode it was saved with
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load expense.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadExpense();

    return () => {
      active = false;
    };
  }, [expenseId]);

  // ---- Calculations (run on every render, so the counter updates while typing) ----
  const validAmount = moneyPattern.test(amount.trim()) && textToCents(amount) > 0;
  const totalCents = validAmount ? textToCents(amount) : 0;

  // Equal split: between the SAME people as the original expense
  const equalPeopleIds = expense?.splits.map((split) => split.user.id) ?? [];
  const equalShares = equalPeopleIds.length > 0 ? splitEquallyCents(totalCents, equalPeopleIds) : [];

  // Custom split: whatever is typed in the boxes
  const hasInvalidCustomAmount = people.some((person) => {
    const value = (customAmounts[person.id] ?? "").trim();
    return value !== "" && !moneyPattern.test(value);
  });
  const customTotalCents = people.reduce(
    (sum, person) => sum + textToCents(customAmounts[person.id] ?? ""),
    0
  );
  const remainingCents = totalCents - customTotalCents;

  const nameOf = (userId: string) => people.find((person) => person.id === userId)?.name ?? "Unknown";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); // stop the page from reloading
    setError("");

    // Validate before calling the API
    if (!description.trim()) {
      setError("Please enter a description.");
      return;
    }

    if (!validAmount) {
      setError("Please enter a valid amount, e.g. 25.50");
      return;
    }

    if (!date) {
      setError("Please choose a date.");
      return;
    }

    if (splitMethod === "custom") {
      if (hasInvalidCustomAmount) {
        setError("Each custom amount must be a number with up to 2 decimals.");
        return;
      }

      if (customTotalCents === 0) {
        setError("Enter an amount for at least one person.");
        return;
      }

      if (remainingCents !== 0) {
        setError(
          remainingCents > 0
            ? `Still $${centsToText(remainingCents)} left to assign.`
            : `You assigned $${centsToText(-remainingCents)} too much.`
        );
        return;
      }
    }

    const token = sessionStorage.getItem("token");
    if (!token || !expenseId || !expense) {
      setError("Please log in first.");
      return;
    }

    // Always send the exact shares, for both methods.
    // (If we sent nothing, the backend would keep the OLD shares when the amount is unchanged.)
    const splits =
      splitMethod === "equal"
        ? equalShares.map(({ userId, cents }) => ({ userId, amount: centsToText(cents) }))
        : people
            .filter((person) => textToCents(customAmounts[person.id] ?? "") > 0)
            .map((person) => ({
              userId: person.id,
              amount: centsToText(textToCents(customAmounts[person.id] ?? "")),
            }));

    try {
      setSaving(true);

      // PUT /api/expenses/:expenseId
      await updateExpense(
        expenseId,
        { description: description.trim(), amount: totalCents / 100, splits, date, category },
        token
      );

      // Back to the group page to see the new balances
      navigate(`/groups/${expense.groupId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update expense.");
    } finally {
      setSaving(false);
    }
  };

  // Only the payer can edit (the backend checks this too)
  const canEdit = expense !== null && expense.paidBy.id === currentUserId;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-xl px-6 py-8">
        <Link
          to={expense ? `/groups/${expense.groupId}` : "/expenses"}
          className="text-sm text-gray-600 hover:underline"
        >
          ← Back
        </Link>

        <div className="mt-4 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-gray-900">Edit Expense</h2>

          {loading ? (
            <p className="mt-4 text-gray-500">Loading expense...</p>
          ) : loadError ? (
            <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-700">
              {loadError}
            </p>
          ) : !canEdit ? (
            <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-700">
              Only the person who paid can edit this expense.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Description */}
              <div>
                <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <input
                  id="description"
                  type="text"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>

              {/* Amount */}
              <div>
                <label htmlFor="amount" className="mb-1 block text-sm font-medium text-gray-700">
                  Amount ($)
                </label>
                <input
                  id="amount"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>

              {/* Date + Category, side by side */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="date" className="mb-1 block text-sm font-medium text-gray-700">
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    value={date}
                    max={todayDateText()} // no future days
                    onChange={(event) => setDate(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label htmlFor="category" className="mb-1 block text-sm font-medium text-gray-700">
                    Category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.icon} {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Equal / Custom switch */}
              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">Split method</p>
                <div className="grid grid-cols-2 gap-2">
                  {(["equal", "custom"] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSplitMethod(method)}
                      aria-pressed={splitMethod === method}
                      className={`rounded-lg border p-2 text-sm font-medium ${
                        splitMethod === method
                          ? "border-purple-600 bg-purple-50 text-purple-700"
                          : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {method === "equal" ? "Split equally" : "Custom amounts"}
                    </button>
                  ))}
                </div>
              </div>

              {splitMethod === "equal" ? (
                /* Equal: show each person's share */
                <div className="rounded-lg bg-purple-50 p-4 text-sm text-gray-700">
                  <p className="font-medium">
                    Split equally between {equalShares.length} people
                  </p>
                  {validAmount && (
                    <ul className="mt-2 space-y-1">
                      {equalShares.map(({ userId, cents }) => (
                        <li key={userId} className="flex justify-between">
                          <span>{nameOf(userId)}</span>
                          <span>${centsToText(cents)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                /* Custom: one amount box per person */
                <div className="rounded-lg border border-gray-200 p-3">
                  <ul className="space-y-2">
                    {people.map((person) => (
                      <li key={person.id} className="flex items-center gap-3">
                        <label htmlFor={`custom-${person.id}`} className="flex-1 text-sm text-gray-700">
                          {person.name}
                        </label>

                        <div className="relative w-32">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                            $
                          </span>
                          <input
                            id={`custom-${person.id}`}
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            value={customAmounts[person.id] ?? ""}
                            onChange={(event) =>
                              // Copy the old object and change only this person
                              setCustomAmounts((old) => ({ ...old, [person.id]: event.target.value }))
                            }
                            className="w-full rounded-lg border border-gray-300 p-2 pl-7 text-right"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Live "remaining" counter */}
                  <p
                    className={`mt-3 text-right text-sm font-medium ${
                      remainingCents === 0 && totalCents > 0 ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {!validAmount
                      ? "Enter the total amount first."
                      : remainingCents === 0
                        ? "✓ Adds up to the total"
                        : remainingCents > 0
                          ? `Remaining: $${centsToText(remainingCents)}`
                          : `Over by: $${centsToText(-remainingCents)}`}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    Leave a box empty if that person is not part of this expense.
                  </p>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <Link
                  to={`/groups/${expense?.groupId}`}
                  className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default EditExpense;
