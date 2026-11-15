
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import BalanceCard from "../components/BalanceCard";
import GroupCard from "../components/GroupCard";
import ExpenseCard from "../components/ExpenseCard";
import Navbar from "../components/Navbar";


import { fetchGroups, type Group } from "../services/group.service";

function Dashboard() {
    const navigate = useNavigate();
  // Store groups, loading status and errors.
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Temporary balance data until the Expense API is ready.
  const toPay = 100;
  const toReceive = 350;
  const netBalance = toReceive - toPay;

  // Temporary expense data.
  const expenses = [
    {
      id: 1,
      title: "Groceries",
      group: "Family Expenses",
      paidBy: "You",
      amount: 120,
      date: "28 Oct 2026",
    },
    {
      id: 2,
      title: "Electricity Bill",
      group: "Sydney Housemates",
      paidBy: "Bharat",
      amount: 180,
      date: "26 Oct 2026",
    },
    {
      id: 3,
      title: "Restaurant",
      group: "Gold Coast Trip",
      paidBy: "You",
      amount: 95,
      date: "24 Oct 2026",
    },
  ];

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

        const data = await fetchGroups(token);

        if (active) {
          setGroups(data);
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

        {/* Balance cards - sample data */}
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
                    balance={0}
                   onAddMember={() => navigate(`/groups/${group.id}/add-member`)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Recent Expenses - sample data */}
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

            <div className="space-y-4">
              {expenses.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  title={expense.title}
                  group={expense.group}
                  paidBy={expense.paidBy}
                  amount={expense.amount}
                  date={expense.date}
                />
              ))}
            </div>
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