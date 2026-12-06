
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import BalanceCard from "../components/BalanceCard";
import GroupCard from "../components/GroupCard";
import ExpenseCard from "../components/ExpenseCard";
import Navbar from "../components/Navbar";


import {
  fetchBalances,
  fetchGroups,
  fetchRecentExpenses,
  type Balances,
  type Group,
  type RecentExpense,
} from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";

function Dashboard() {
    const navigate = useNavigate();
  // Store groups, loading status and errors.
  const [groups, setGroups] = useState<Group[]>([]);
  const [currentUserId, setCurrentUserId] = useState(""); // to know which groups I created
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Real balances from the backend (null until loaded)
  const [balances, setBalances] = useState<Balances | null>(null);
  const [balancesError, setBalancesError] = useState("");

  // Load balances when Dashboard opens
  useEffect(() => {
    let active = true;

    const loadBalances = async () => {
      try {
        const token = sessionStorage.getItem("token");
        if (!token) return; // the groups section already shows "Please log in first."

        const data = await fetchBalances(token); // GET /api/expenses/balances

        if (active) setBalances(data);
      } catch (err) {
        if (active) {
          setBalancesError(err instanceof Error ? err.message : "Failed to load balances.");
        }
      }
    };

    void loadBalances();

    return () => {
      active = false;
    };
  }, []);

  // The backend sends money as text ("106.00"), so turn it into numbers for the cards.
  // While loading (balances is null) everything shows 0.
  const toPay = Number(balances?.toPay ?? 0);
  const toReceive = Number(balances?.toReceive ?? 0);
  const netBalance = Number(balances?.netBalance ?? 0);

  // Find my balance in one group (0 if not loaded yet)
  const getGroupBalance = (groupId: string) => {
    const found = balances?.groups.find((group) => group.groupId === groupId);
    return Number(found?.balance ?? 0);
  };

  // Real recent expenses from the backend
  const [expenses, setExpenses] = useState<RecentExpense[]>([]);
  const [expensesLoading, setExpensesLoading] = useState(true);
  const [expensesError, setExpensesError] = useState("");

  // Load recent expenses when Dashboard opens
  useEffect(() => {
    let active = true;

    const loadExpenses = async () => {
      try {
        const token = sessionStorage.getItem("token");
        if (!token) return; // the groups section already shows "Please log in first."

        const data = await fetchRecentExpenses(token); // GET /api/expenses/recent

        if (active) setExpenses(data);
      } catch (err) {
        if (active) {
          setExpensesError(err instanceof Error ? err.message : "Failed to load expenses.");
        }
      } finally {
        if (active) setExpensesLoading(false);
      }
    };

    void loadExpenses();

    return () => {
      active = false;
    };
  }, []);

  // Fetch the logged-in user's groups when Dashboard opens.
  useEffect(() => {
    console.log("Dashboard useEffect executed");
    let active = true;

    const loadGroups = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          setError("Please log in first.");
          return;
        }

        // Run both requests at the same time
        const [data, userId] = await Promise.all([
          fetchGroups(token),        // GET /api/groups
          fetchCurrentUserId(token), // GET /api/profile
        ]);

        if (active) {
          setGroups(data);
          setCurrentUserId(userId);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load groups."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadGroups();

    // Ignore results if the component has unmounted.
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Dashboard header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              Dashboard
            </h2>
            <p className="mt-2 text-gray-600">
              Manage your family expenses in one place.
            </p>
          </div>

          <div className="flex gap-3">
            <Link
              to="/groups/create"
              className="rounded-lg border border-purple-600 bg-white px-4 py-2 font-medium text-purple-600 hover:bg-purple-50"
            >
              + Create Group
            </Link>

            <Link
              to="/expenses/create"
              className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
            >
              + Add Expense
            </Link>
          </div>
        </div>

        {/* Balance cards */}
        {balancesError && (
          <p role="alert" className="mt-6 text-sm text-red-600">
            {balancesError}
          </p>
        )}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <BalanceCard
            title="Net Balance"
            amount={netBalance}
            description="Your overall balance"
            color={netBalance >= 0 ? "text-green-600" : "text-red-500"}
          />

          <BalanceCard
            title="To Pay"
            amount={toPay}
            description="Money you need to pay"
            color="text-red-500"
          />

          <BalanceCard
            title="To Receive"
            amount={toReceive}
            description="Money others need to pay you"
            color="text-green-600"
          />
        </div>

        {/* Groups and expenses */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* My Groups */}
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                My Groups
              </h3>

              <Link
                to="/groups"
                className="text-sm font-medium text-purple-600 hover:underline"
              >
                View All
              </Link>
            </div>

            {loading ? (
              <p className="text-gray-500">Loading groups...</p>
            ) : error ? (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            ) : groups.length === 0 ? (
              <p className="text-gray-500">
                No groups yet. Create your first group!
              </p>
            ) : (
              <div className="space-y-4">
                {groups.map((group) => (
                  <GroupCard
                    key={group.id}
                    name={group.name}
                    members={group._count?.members ?? 0}
                    balance={getGroupBalance(group.id)}
                    // Only the creator can add members, so only show the button to them
                    onAddMember={
                      group.createdById === currentUserId
                        ? () => navigate(`/groups/${group.id}/add-member`)
                        : undefined
                    }
                    onView={() => navigate(`/groups/${group.id}`)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Recent Expenses */}
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Recent Expenses
              </h3>

              <Link
                to="/expenses"
                className="text-sm font-medium text-purple-600 hover:underline"
              >
                View All
              </Link>
            </div>

            {expensesLoading ? (
              <p className="text-gray-500">Loading expenses...</p>
            ) : expensesError ? (
              <p role="alert" className="text-red-600">
                {expensesError}
              </p>
            ) : expenses.length === 0 ? (
              <p className="text-gray-500">
                No expenses yet. Add your first expense!
              </p>
            ) : (
              <div className="space-y-4">
                {expenses.map((expense) => (
                  <ExpenseCard
                    key={expense.id}
                    title={expense.description}
                    group={expense.group.name}
                    paidBy={expense.paidBy.name}
                    amount={Number(expense.amount)} // "212.00" -> 212
                    date={new Date(expense.createdAt).toLocaleDateString("en-AU", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })} // -> "27 Nov 2026"
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <footer className="mt-10 text-center text-sm text-gray-400">
          FamilySplit — Split expenses, stay connected.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;


/**
 * useNavigate — Navigate when an action happens
Use it when a user clicks a button, submits a form, or completes an action.

Navigate — Redirect during rendering
Use it when you want React to redirect based on a condition
 */