import { useState, type FormEvent } from "react";

import { createSettlement, type MemberBalance } from "../services/group.service";

interface SettleUpFormProps {
  groupId: string;
  currentUserId: string;
  balances: MemberBalance[]; // everyone's balance in this group
  onSettled: () => void;     // called after a payment is saved (to reload the page data)
}

// "Settle up" form: record that I paid another member back.
function SettleUpForm({ groupId, currentUserId, balances, onSettled }: SettleUpFormProps) {
  const [toUserId, setToUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // My own balance (negative = I owe money)
  const myBalance = Number(
    balances.find((member) => member.user.id === currentUserId)?.balance ?? 0
  );

  // Everyone except me can be paid
  const otherMembers = balances.filter((member) => member.user.id !== currentUserId);

  // When I pick a person, suggest an amount:
  // the smaller of "what I owe" and "what they get back".
  // e.g. I owe 106, Ram gets back 212 -> suggest 106
  const handlePersonChange = (userId: string) => {
    setToUserId(userId);
    setSuccess("");

    const person = balances.find((member) => member.user.id === userId);
    const theyGetBack = Number(person?.balance ?? 0);

    if (myBalance < 0 && theyGetBack > 0) {
      setAmount(Math.min(-myBalance, theyGetBack).toFixed(2));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); // stop the page from reloading
    setError("");
    setSuccess("");

    // Validate before calling the API
    if (!toUserId) {
      setError("Please choose who you paid.");
      return;
    }

    // Positive number with max 2 decimals, e.g. "10", "10.5", "10.50"
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) <= 0) {
      setError("Please enter a valid amount, e.g. 25.50");
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setError("Please log in first.");
      return;
    }

    try {
      setSaving(true);

      // POST /api/groups/:groupId/settlements
      await createSettlement(groupId, { toUserId, amount: Number(amount) }, token);

      const name = otherMembers.find((member) => member.user.id === toUserId)?.user.name;
      setSuccess(`Payment of $${Number(amount).toFixed(2)} to ${name} recorded.`);
      setToUserId("");
      setAmount("");

      onSettled(); // parent reloads balances
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="h-fit rounded-xl bg-white p-6 shadow-sm">
      <h3 className="text-xl font-bold text-gray-900">Settle Up</h3>
      <p className="mt-1 text-sm text-gray-500">
        {myBalance < 0
          ? `You owe $${Math.abs(myBalance).toFixed(2)} in this group.`
          : "You don't owe anything in this group."}
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {/* Who did I pay? */}
        <div>
          <label htmlFor="toUserId" className="mb-1 block text-sm font-medium text-gray-700">
            I paid
          </label>
          <select
            id="toUserId"
            value={toUserId}
            onChange={(event) => handlePersonChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">Choose a member</option>
            {otherMembers.map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.name}
              </option>
            ))}
          </select>
        </div>

        {/* How much? */}
        <div>
          <label htmlFor="settleAmount" className="mb-1 block text-sm font-medium text-gray-700">
            Amount ($)
          </label>
          <input
            id="settleAmount"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg bg-green-100 p-3 text-sm text-green-700">{success}</p>
        )}

        <button
          type="submit"
          disabled={saving || otherMembers.length === 0}
          className="w-full rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Record Payment"}
        </button>
      </form>
    </section>
  );
}

export default SettleUpForm;
