import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import ExpenseCard from "../components/ExpenseCard";
import {
  fetchGroupBalances,
  fetchGroupExpenses,
  fetchGroups,
  type GroupExpense,
  type MemberBalance,
} from "../services/group.service";

function GroupDetails() {
  // Read the group ID from the URL: /groups/:groupId
  const { groupId } = useParams<{ groupId: string }>();

  const [groupName, setGroupName] = useState("");
  const [balances, setBalances] = useState<MemberBalance[]>([]);
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load everything for this group when the page opens
  useEffect(() => {
    let active = true;

    const loadGroup = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        if (!groupId) {
          throw new Error("Group ID is missing.");
        }

        // Run the 3 requests at the same time
        const [groups, balancesData, expensesData] = await Promise.all([
          fetchGroups(token),                  // to find this group's name
          fetchGroupBalances(groupId, token),  // GET /api/groups/:groupId/balances
          fetchGroupExpenses(groupId, token),  // GET /api/groups/:groupId/expenses
        ]);

        if (active) {
          const group = groups.find((item) => item.id === groupId);
          setGroupName(group?.name ?? "Group");
          setBalances(balancesData);
          setExpenses(expensesData);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load group.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadGroup();

    return () => {
      active = false;
    };
  }, [groupId]);

  // Total of all expenses in this group, e.g. "212.00" + "50.00" -> 262
  const totalSpent = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Link to="/dashboard" className="text-sm text-gray-600 hover:underline">
          ← Back to Dashboard
        </Link>

        {loading ? (
          <p className="mt-6 text-gray-500">Loading group...</p>
        ) : error ? (
          <p role="alert" className="mt-6 rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </p>
        ) : (
          <>
            {/* Header */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{groupName}</h2>
                <p className="mt-2 text-gray-600">
                  {balances.length} members · ${totalSpent.toFixed(2)} spent in total
                </p>
              </div>

              <div className="flex gap-3">
                <Link
                  to={`/groups/${groupId}/add-member`}
                  className="rounded-lg border border-purple-600 bg-white px-4 py-2 font-medium text-purple-600 hover:bg-purple-50"
                >
                  + Add Member
                </Link>

                <Link
                  to={`/expenses/create?groupId=${groupId}`}
                  className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
                >
                  + Add Expense
                </Link>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Members and their balances */}
              <section className="h-fit rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Balances</h3>

                <ul className="divide-y divide-gray-100">
                  {balances.map((member) => {
                    const balance = Number(member.balance);

                    return (
                      <li
                        key={member.user.id}
                        className="flex items-center justify-between py-3"
                      >
                        <div>
                          <p className="font-medium text-gray-800">{member.user.name}</p>
                          <p className="text-xs text-gray-400">
                            Paid ${Number(member.totalPaid).toFixed(2)} · Share $
                            {Number(member.totalShare).toFixed(2)}
                          </p>
                        </div>

                        <p
                          className={`text-sm font-semibold ${
                            balance > 0
                              ? "text-green-600"
                              : balance < 0
                                ? "text-red-500"
                                : "text-gray-400"
                          }`}
                        >
                          {balance > 0
                            ? `Gets back $${balance.toFixed(2)}`
                            : balance < 0
                              ? `Owes $${Math.abs(balance).toFixed(2)}`
                              : "Settled"}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Expenses of this group */}
              <section className="rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Expenses</h3>

                {expenses.length === 0 ? (
                  <p className="text-gray-500">No expenses in this group yet.</p>
                ) : (
                  <div className="space-y-4">
                    {expenses.map((expense) => (
                      <ExpenseCard
                        key={expense.id}
                        title={expense.description}
                        group={`Split between ${expense.splits.length} members`}
                        paidBy={expense.paidBy.name}
                        amount={Number(expense.amount)}
                        date={new Date(expense.createdAt).toLocaleDateString("en-AU", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default GroupDetails;
