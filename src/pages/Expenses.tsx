import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import ExpenseCard from "../components/ExpenseCard";
import { deleteExpense, fetchAllExpenses, type RecentExpense } from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";

// "View All" expenses page  ->  /expenses
function Expenses() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<RecentExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // For deleting expenses (same idea as the Group page)
  const [currentUserId, setCurrentUserId] = useState(""); // to know which expenses I paid
  const [deletingId, setDeletingId] = useState("");       // expense being deleted right now
  const [deleteError, setDeleteError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);          // +1 = load the list again

  // Load all my expenses when the page opens
  useEffect(() => {
    let active = true;

    const loadExpenses = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        // Run both requests at the same time
        const [data, userId] = await Promise.all([
          fetchAllExpenses(token),   // GET /api/expenses
          fetchCurrentUserId(token), // GET /api/profile
        ]);

        if (active) {
          setExpenses(data);
          setCurrentUserId(userId);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load expenses.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadExpenses();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Delete one expense, then load the list again
  const handleDelete = async (expenseId: string, description: string) => {
    // Ask before deleting — this cannot be undone
    if (!window.confirm(`Delete "${description}"? This cannot be undone.`)) {
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setDeleteError("Please log in first.");
      return;
    }

    try {
      setDeleteError("");
      setDeletingId(expenseId);

      await deleteExpense(expenseId, token); // DELETE /api/expenses/:expenseId

      setReloadKey((key) => key + 1); // refresh the list, count and total
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete expense.");
    } finally {
      setDeletingId("");
    }
  };

  // Total of all expenses, e.g. "212.00" + "50.00" -> 262
  const total = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <Link to="/dashboard" className="text-sm text-gray-600 hover:underline">
          ← Back to Dashboard
        </Link>

        {/* Header */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">All Expenses</h2>
            <p className="mt-2 text-gray-600">
              {loading
                ? "Expenses from all your groups, newest first."
                : `${expenses.length} expenses · $${total.toFixed(2)} in total`}
            </p>
          </div>

          <Link
            to="/expenses/create"
            className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
          >
            + Add Expense
          </Link>
        </div>

        {/* Expense list */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          {deleteError && (
            <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
              {deleteError}
            </p>
          )}

          {loading ? (
            <p className="text-gray-500">Loading expenses...</p>
          ) : error ? (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          ) : expenses.length === 0 ? (
            <p className="text-gray-500">No expenses yet. Add your first expense!</p>
          ) : (
            <div className="space-y-4">
              {expenses.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  title={expense.description}
                  group={expense.group.name}
                  paidBy={expense.paidBy.name}
                  amount={Number(expense.amount)}
                  date={new Date(expense.createdAt).toLocaleDateString("en-AU", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  // Only the person who paid can edit / delete, so only show the buttons to them
                  onEdit={
                    expense.paidBy.id === currentUserId
                      ? () => navigate(`/expenses/${expense.id}/edit`)
                      : undefined
                  }
                  onDelete={
                    expense.paidBy.id === currentUserId
                      ? () => handleDelete(expense.id, expense.description)
                      : undefined
                  }
                  deleting={deletingId === expense.id}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Expenses;
