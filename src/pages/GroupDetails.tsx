import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import ExpenseCard from "../components/ExpenseCard";
import { formatExpenseDate } from "../utils/expenseDisplay";
import SettleUpForm from "../components/SettleUpForm";
import {
  deleteExpense,
  deleteSettlement,
  fetchGroupBalances,
  fetchGroupExpenses,
  fetchGroups,
  fetchGroupSettlements,
  removeGroupMember,
  renameGroup,
  deleteGroup,
  type GroupExpense,
  type MemberBalance,
  type Settlement,
} from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";
import { suggestPayments } from "../utils/suggestPayments";

function GroupDetails() {
  // Read the group ID from the URL: /groups/:groupId
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();

  const [groupName, setGroupName] = useState("");
  const [balances, setBalances] = useState<MemberBalance[]>([]);
  const [expenses, setExpenses] = useState<GroupExpense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]); // payment history
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // For deleting expenses
  const [currentUserId, setCurrentUserId] = useState(""); // to know which expenses I paid
  const [deletingId, setDeletingId] = useState("");       // expense being deleted right now
  const [deleteError, setDeleteError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);          // +1 = load the data again

  // For removing members / leaving the group
  const [creatorId, setCreatorId] = useState("");         // who created the group
  const [removingId, setRemovingId] = useState("");       // member being removed right now
  const [memberError, setMemberError] = useState("");

  // For deleting payments
  const [deletingPaymentId, setDeletingPaymentId] = useState(""); // payment being deleted right now
  const [paymentError, setPaymentError] = useState("");

  // For renaming / deleting the group (creator only)
  const [isRenaming, setIsRenaming] = useState(false);    // true = show the name text box
  const [newName, setNewName] = useState("");             // text typed in the box
  const [savingName, setSavingName] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);
  const [groupError, setGroupError] = useState("");

  // Load everything for this group when the page opens (and again when reloadKey changes)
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

        // Run the 5 requests at the same time
        const [groups, balancesData, expensesData, userId, settlementsData] = await Promise.all([
          fetchGroups(token),                  // to find this group's name
          fetchGroupBalances(groupId, token),  // GET /api/groups/:groupId/balances
          fetchGroupExpenses(groupId, token),  // GET /api/groups/:groupId/expenses
          fetchCurrentUserId(token),           // GET /api/profile
          fetchGroupSettlements(groupId, token), // GET /api/groups/:groupId/settlements
        ]);

        if (active) {
          const group = groups.find((item) => item.id === groupId);
          setGroupName(group?.name ?? "Group");
          setCreatorId(group?.createdById ?? "");
          setBalances(balancesData);
          setExpenses(expensesData);
          setCurrentUserId(userId);
          setSettlements(settlementsData);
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
  }, [groupId, reloadKey]);

  // Delete one expense, then load the balances and expenses again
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

      setReloadKey((key) => key + 1); // refresh balances and expenses
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete expense.");
    } finally {
      setDeletingId("");
    }
  };

  // Remove a member, or leave the group (when memberId is me)
  const handleRemoveMember = async (memberId: string, name: string) => {
    const isLeaving = memberId === currentUserId;

    const question = isLeaving
      ? `Leave "${groupName}"? You will no longer see this group.`
      : `Remove ${name} from "${groupName}"?`;

    if (!window.confirm(question)) {
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token || !groupId) {
      setMemberError("Please log in first.");
      return;
    }

    try {
      setMemberError("");
      setRemovingId(memberId);

      await removeGroupMember(groupId, memberId, token); // DELETE /api/groups/:groupId/members/:userId

      if (isLeaving) {
        navigate("/groups", { replace: true }); // I'm not in this group anymore
      } else {
        setReloadKey((key) => key + 1);        // refresh the member list
      }
    } catch (err) {
      // e.g. "Balance must be settled ($0.00) before leaving"
      setMemberError(err instanceof Error ? err.message : "Failed to remove member.");
    } finally {
      setRemovingId("");
    }
  };

  // Delete a payment I made, then reload (the debt comes back)
  const handleDeletePayment = async (paymentId: string, toName: string, amount: string) => {
    if (!window.confirm(`Delete your $${Number(amount).toFixed(2)} payment to ${toName}?`)) {
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token || !groupId) {
      setPaymentError("Please log in first.");
      return;
    }

    try {
      setPaymentError("");
      setDeletingPaymentId(paymentId);

      await deleteSettlement(groupId, paymentId, token); // DELETE /api/groups/:groupId/settlements/:id

      setReloadKey((key) => key + 1); // refresh payments and balances
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : "Failed to delete payment.");
    } finally {
      setDeletingPaymentId("");
    }
  };

  // Open the rename box, filled with the current name
  const startRenaming = () => {
    setNewName(groupName);
    setGroupError("");
    setIsRenaming(true);
  };

  // Save the new group name
  const handleRename = async (event: React.FormEvent) => {
    event.preventDefault(); // stop the page from reloading

    const name = newName.trim();

    // Same rules as the backend
    if (!name) {
      setGroupError("Group name is required.");
      return;
    }
    if (name.length > 100) {
      setGroupError("Group name must be 100 characters or fewer.");
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token || !groupId) {
      setGroupError("Please log in first.");
      return;
    }

    try {
      setSavingName(true);
      setGroupError("");

      await renameGroup(groupId, name, token); // PATCH /api/groups/:groupId

      setGroupName(name);   // show the new name right away
      setIsRenaming(false); // close the box
    } catch (err) {
      setGroupError(err instanceof Error ? err.message : "Failed to rename group.");
    } finally {
      setSavingName(false);
    }
  };

  // Is everyone at $0? (needed before deleting the group)
  const everyoneSettled = balances.every((member) => Number(member.balance) === 0);

  // Delete the whole group, then go to My Groups
  const handleDeleteGroup = async () => {
    // Check first, so we can explain why it's not allowed (the backend checks again)
    if (!everyoneSettled) {
      setGroupError("Everyone must be settled up ($0.00) before the group can be deleted.");
      return;
    }

    if (
      !window.confirm(
        `Delete "${groupName}"? All its expenses and payments will be deleted. This cannot be undone.`
      )
    ) {
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token || !groupId) {
      setGroupError("Please log in first.");
      return;
    }

    try {
      setDeletingGroup(true);
      setGroupError("");

      await deleteGroup(groupId, token); // DELETE /api/groups/:groupId

      navigate("/groups", { replace: true }); // the group is gone, so leave this page
    } catch (err) {
      setGroupError(err instanceof Error ? err.message : "Failed to delete group.");
      setDeletingGroup(false);
    }
  };

  // "Who owes whom" suggestions, calculated from the balances (no API call needed)
  const suggestions = suggestPayments(balances);

  // Am I the person who created this group?
  const isCreator = currentUserId !== "" && currentUserId === creatorId;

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
                {isRenaming ? (
                  /* Rename box (creator only) */
                  <form onSubmit={handleRename} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label="Group name"
                      value={newName}
                      onChange={(event) => setNewName(event.target.value)}
                      maxLength={100}
                      autoFocus
                      className="rounded-lg border border-gray-300 px-3 py-2 text-xl font-bold text-gray-900"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {savingName ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRenaming(false);
                        setGroupError("");
                      }}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-3">
                    <h2 className="text-3xl font-bold text-gray-900">{groupName}</h2>
                    {isCreator && (
                      <button
                        type="button"
                        onClick={startRenaming}
                        className="text-sm font-medium text-purple-600 hover:underline"
                      >
                        ✏️ Rename
                      </button>
                    )}
                  </div>
                )}
                <p className="mt-2 text-gray-600">
                  {balances.length} members · ${totalSpent.toFixed(2)} spent in total
                </p>
              </div>

              <div className="flex gap-3">
                {/* Only the creator can add members */}
                {isCreator && (
                  <Link
                    to={`/groups/${groupId}/add-member`}
                    className="rounded-lg border border-purple-600 bg-white px-4 py-2 font-medium text-purple-600 hover:bg-purple-50"
                  >
                    + Add Member
                  </Link>
                )}

                <Link
                  to={`/expenses/create?groupId=${groupId}`}
                  className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
                >
                  + Add Expense
                </Link>

                {/* Everyone except the creator can leave */}
                {!isCreator && currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(currentUserId, "")}
                    disabled={removingId === currentUserId}
                    className="rounded-lg border border-red-500 bg-white px-4 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {removingId === currentUserId ? "Leaving..." : "Leave Group"}
                  </button>
                )}

                {/* Only the creator can delete the whole group */}
                {isCreator && (
                  <button
                    type="button"
                    onClick={handleDeleteGroup}
                    disabled={deletingGroup}
                    className="rounded-lg border border-red-500 bg-white px-4 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingGroup ? "Deleting..." : "Delete Group"}
                  </button>
                )}
              </div>
            </div>

            {/* Rename / delete errors */}
            {groupError && (
              <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {groupError}
              </p>
            )}

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Left column: balances + settle up */}
              <div className="space-y-6">
              {/* Members and their balances */}
              <section className="h-fit rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Balances</h3>

                {memberError && (
                  <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                    {memberError}
                  </p>
                )}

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

                        {/* Only the creator can remove others */}
                        {isCreator && member.user.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member.user.id, member.user.name)}
                            disabled={removingId === member.user.id}
                            className="ml-4 text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                          >
                            {removingId === member.user.id ? "Removing..." : "Remove"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Who owes whom: simplest way to settle everyone */}
              <section className="h-fit rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Who Owes Whom</h3>

                {suggestions.length === 0 ? (
                  <p className="text-gray-500">Everyone is settled up. 🎉</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {suggestions.map((payment) => {
                      const iPay = payment.from.id === currentUserId;
                      const iReceive = payment.to.id === currentUserId;

                      return (
                        <li
                          key={`${payment.from.id}-${payment.to.id}`}
                          className={`flex items-center justify-between py-3 ${
                            iPay || iReceive ? "font-semibold" : ""
                          }`}
                        >
                          <p className="text-gray-800">
                            {iPay ? "You" : payment.from.name}
                            <span className="mx-2 text-gray-400">→</span>
                            {iReceive ? "you" : payment.to.name}
                          </p>

                          <p className={iPay ? "text-red-500" : iReceive ? "text-green-600" : "text-gray-700"}>
                            ${payment.amount.toFixed(2)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Record a payment; after saving, reload balances */}
              {groupId && (
                <SettleUpForm
                  groupId={groupId}
                  currentUserId={currentUserId}
                  balances={balances}
                  onSettled={() => setReloadKey((key) => key + 1)}
                />
              )}

              {/* Payment history: who paid whom */}
              <section className="h-fit rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Payments</h3>

                {paymentError && (
                  <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                    {paymentError}
                  </p>
                )}

                {settlements.length === 0 ? (
                  <p className="text-gray-500">No payments yet.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {settlements.map((payment) => (
                      <li key={payment.id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="font-medium text-gray-800">
                            {/* Show "You" instead of my own name */}
                            {payment.fromUser.id === currentUserId ? "You" : payment.fromUser.name}
                            {" paid "}
                            {payment.toUser.id === currentUserId ? "you" : payment.toUser.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {new Date(payment.createdAt).toLocaleDateString("en-AU", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-semibold text-green-600">
                            ${Number(payment.amount).toFixed(2)}
                          </p>

                          {/* Only the person who paid can delete it */}
                          {payment.fromUser.id === currentUserId && (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeletePayment(payment.id, payment.toUser.name, payment.amount)
                              }
                              disabled={deletingPaymentId === payment.id}
                              className="mt-1 text-xs font-medium text-red-500 hover:underline disabled:opacity-50"
                            >
                              {deletingPaymentId === payment.id ? "Deleting..." : "Delete"}
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              </div>

              {/* Expenses of this group */}
              <section className="rounded-xl bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Expenses</h3>

                {deleteError && (
                  <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                    {deleteError}
                  </p>
                )}

                {expenses.length === 0 ? (
                  <p className="text-gray-500">No expenses in this group yet.</p>
                ) : (
                  <div className="space-y-4">
                    {expenses.map((expense) => (
                      <ExpenseCard
                        key={expense.id}
                        title={expense.description}
                        category={expense.category}
                        group={`Split between ${expense.splits.length} members`}
                        paidBy={expense.paidBy.name}
                        amount={Number(expense.amount)}
                        date={formatExpenseDate(expense.spentAt)}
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
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default GroupDetails;
