import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import { fetchExpense, updateExpense, type GroupExpense } from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";

// Edit Expense page  ->  /expenses/:expenseId/edit
function EditExpense() {
  const { expenseId } = useParams<{ expenseId: string }>();
  const navigate = useNavigate();

  const [expense, setExpense] = useState<GroupExpense | null>(null); // the original expense
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Form fields
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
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

        if (active) {
          setExpense(expenseData);
          setCurrentUserId(userId);
          setDescription(expenseData.description);
          setAmount(Number(expenseData.amount).toFixed(2)); // "212.00"
        }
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

  // Split preview: same people as before, new amount
  const people = expense?.splits.map((split) => split.user.name) ?? [];
  const amountNumber = Number(amount);
  const validAmount = /^\d+(\.\d{1,2})?$/.test(amount.trim()) && amountNumber > 0;
  const perPerson = validAmount && people.length > 0 ? amountNumber / people.length : 0;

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

    const token = sessionStorage.getItem("token");
    if (!token || !expenseId || !expense) {
      setError("Please log in first.");
      return;
    }

    try {
      setSaving(true);

      // PUT /api/expenses/:expenseId
      await updateExpense(
        expenseId,
        { description: description.trim(), amount: amountNumber },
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

              {/* Split preview */}
              <div className="rounded-lg bg-purple-50 p-4 text-sm text-gray-700">
                <p className="font-medium">
                  Split equally between {people.length} people
                  {validAmount && ` · about $${perPerson.toFixed(2)} each`}
                </p>
                <p className="mt-1 text-gray-500">{people.join(", ")}</p>
              </div>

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
