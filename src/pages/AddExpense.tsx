
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { CATEGORIES, todayDateText } from "../utils/expenseDisplay";
import { centsToText, moneyPattern, splitByWeightsCents, textToCents } from "../utils/money";

import {
  fetchGroups,
  fetchGroupMembers,
  createExpense,
  type Group,
  type GroupMember,
} from "../services/group.service";

// How the expense is shared:
//   equal   -> backend splits it equally
//   custom  -> exact $ amount per person
//   percent -> % per person (must add up to 100%)
//   shares  -> shares per person, e.g. 2 : 1 : 1
type SplitMethod = "equal" | "custom" | "percent" | "shares";

const SPLIT_METHODS: { value: SplitMethod; label: string }[] = [
  { value: "equal", label: "Equally" },
  { value: "custom", label: "Exact amounts" },
  { value: "percent", label: "Percentages" },
  { value: "shares", label: "Shares" },
];

function AddExpense() {
  const navigate = useNavigate();

  // A link like /expenses/create?groupId=abc picks that group automatically
  const [searchParams] = useSearchParams();
  const initialGroupId = searchParams.get("groupId") ?? "";

  // STEP 1: Form states
  const [groupId, setGroupId] = useState(initialGroupId);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState("");
  const [date, setDate] = useState(todayDateText()); // "2026-12-20", today by default
  const [category, setCategory] = useState("other");

  const [splitMethod, setSplitMethod] = useState<SplitMethod>("equal");
  // What was typed for each person, one object per method: { [userId]: "60.00" }
  // Kept separately, so switching method doesn't lose what you typed.
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentInputs, setPercentInputs] = useState<Record<string, string>>({});
  const [shareInputs, setShareInputs] = useState<Record<string, string>>({});

  // STEP 2: Group states
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState("");

  // STEP 3: Group member states
  const [members, setMembers] = useState<GroupMember[]>([]);
  // true at the start if a group was already picked from the URL
  const [membersLoading, setMembersLoading] = useState(Boolean(initialGroupId));
  const [membersError, setMembersError] = useState("");

  // STEP 4: Form submission states
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch groups when the page opens
  useEffect(() => {
    let active = true;

    const loadGroups = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        const data = await fetchGroups(token);

        if (active) {
          setGroups(data);
        }
      } catch (err) {
        if (active) {
          setGroupsError(
            err instanceof Error
              ? err.message
              : "Failed to load groups."
          );
        }
      } finally {
        if (active) {
          setGroupsLoading(false);
        }
      }
    };

    void loadGroups();

    return () => {
      active = false;
    };
  }, []);
        
  // Fetch members whenever the selected group changes
  useEffect(() => {
    if (!groupId) return;

    let active = true;

    const loadMembers = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        const data = await fetchGroupMembers(groupId, token);

        if (active) {
          setMembers(data);
        }
      } catch (err) {
        if (active) {
          setMembersError(
            err instanceof Error
              ? err.message
              : "Failed to load members."
          );
        }
      } finally {
        if (active) {
          setMembersLoading(false);
        }
      }
    };

    void loadMembers();

    return () => {
      active = false;
    };
  }, [groupId]);

  // Handle group selection
  const handleGroupChange = (newGroupId: string) => {
    if (newGroupId === groupId) return;

    setGroupId(newGroupId);
    setPaidById("");
    setCustomAmounts({}); // new group = new people
    setPercentInputs({});
    setShareInputs({});
    setMembers([]);
    setMembersError("");
    setMembersLoading(Boolean(newGroupId));
    setError("");
  };

  // STEP 5: Validate the amount
  const numericAmount = Number(amount);

  const isValidAmount =
    /^\d+(\.\d{1,2})?$/.test(amount.trim()) &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    numericAmount <= 9999999999.99;

  // Convert dollars to cents
  const totalCents = isValidAmount
    ? Math.round(numericAmount * 100)
    : 0;

  const memberCount = members.length;

  // Calculate equal shares
  const baseShare =
    memberCount > 0
      ? Math.floor(totalCents / memberCount)
      : 0;

  const remainder =
    memberCount > 0
      ? totalCents % memberCount
      : 0;

  // Find the selected payer
  const payer = members.find(
    (member) => member.user.id === paidById
  );

  // Sort members using the same order as the backend
  const sortedMembers = [...members].sort((a, b) =>
    a.user.id < b.user.id ? -1 : 1
  );

  // ---- Custom / percentage / shares split ----
  // The boxes for the chosen method, and the function that changes them
  const inputs =
    splitMethod === "percent" ? percentInputs : splitMethod === "shares" ? shareInputs : customAmounts;
  const setInputs =
    splitMethod === "percent" ? setPercentInputs : splitMethod === "shares" ? setShareInputs : setCustomAmounts;

  // A number with max 2 decimals, times 100, as a whole number.
  // Works for all three: "$60.50" -> 6050 cents, "33.5%" -> 3350, "2 shares" -> 200.
  // Empty box = 0 (not in the split).
  const inputValueFor = (userId: string) => textToCents(inputs[userId] ?? "");

  // Any box with something that is not a valid number, e.g. "abc" or "10.555"
  const hasInvalidInput = members.some((member) => {
    const value = (inputs[member.user.id] ?? "").trim();
    return value !== "" && !moneyPattern.test(value);
  });

  // Sum of all boxes: cents (custom), hundredths of a % (percent), hundredths of a share (shares)
  const inputTotal = members.reduce((sum, member) => sum + inputValueFor(member.user.id), 0);

  // Custom: how much is still left to assign (negative = too much)
  const remainingCents = totalCents - inputTotal;

  // Percent: 10000 = 100.00%
  const percentLeft = 10000 - inputTotal;

  // Percentages / shares -> exact cents for each person
  const weightedCents = new Map(
    splitByWeightsCents(
      totalCents,
      members.map((member) => ({ userId: member.user.id, weight: inputValueFor(member.user.id) }))
    ).map((part) => [part.userId, part.cents])
  );

  // How many cents this person pays, for the chosen method (not used for "equal")
  const centsFor = (userId: string) =>
    splitMethod === "custom" ? inputValueFor(userId) : weightedCents.get(userId) ?? 0;

  // Generate dynamic split preview
  const splits = sortedMembers.map((member, index) => {
    const shareCents =
      splitMethod === "equal"
        ? baseShare + (index < remainder ? 1 : 0)
        : centsFor(member.user.id);

    const isPayer = member.user.id === paidById;

    const balanceCents = isPayer
      ? totalCents - shareCents
      : -shareCents;

    return {
      id: member.user.id,
      name: member.user.name,
      share: shareCents / 100,
      balance: balanceCents / 100,
    };
  });

  // STEP 6: Submit the expense
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (submitting) return;

    const token = sessionStorage.getItem("token");

    if (!token) {
      return setError("Please log in first.");
    }

    if (!groupId) {
      return setError("Please choose a group.");
    }

    if (!description.trim()) {
      return setError("Description is required.");
    }

    if (!isValidAmount) {
      return setError(
        "Enter a valid positive amount with up to 2 decimal places."
      );
    }

    if (!date) {
      return setError("Please choose a date.");
    }

    if (membersLoading || membersError || !payer) {
      return setError("Please choose a valid payer.");
    }

    // Extra checks for custom / percent / shares
    if (splitMethod !== "equal") {
      if (hasInvalidInput) {
        return setError("Each box must be a number with up to 2 decimals.");
      }

      if (inputTotal === 0) {
        return setError("Fill in at least one person.");
      }

      if (splitMethod === "custom" && remainingCents !== 0) {
        return setError(
          remainingCents > 0
            ? `Still $${centsToText(remainingCents)} left to assign.`
            : `You assigned $${centsToText(-remainingCents)} too much.`
        );
      }

      if (splitMethod === "percent" && percentLeft !== 0) {
        return setError(`Percentages must add up to 100% (now ${centsToText(inputTotal)}%).`);
      }
    }

    // Not equal -> send the exact amount of everyone who pays something.
    // Percentages and shares are already turned into exact cents here,
    // so the backend just sees a normal custom split.
    const customSplits =
      splitMethod === "equal"
        ? undefined // backend splits it equally
        : members
            .filter((member) => centsFor(member.user.id) > 0)
            .map((member) => ({
              userId: member.user.id,
              amount: centsToText(centsFor(member.user.id)), // e.g. "60.00"
            }));

    try {
      setSubmitting(true);

      await createExpense(
        groupId,
        {
          description: description.trim(),
          amount: numericAmount,
          paidById,
          splits: customSplits,
          date,     // "2026-12-20"
          category, // "food"
        },
        token
      );

      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create expense."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Page header */}
        <h2 className="text-3xl font-bold text-gray-900">
          Add Expense
        </h2>

        <p className="mt-2 text-gray-600">
          Record a shared cost. Split it equally, by exact
          amounts, by percentages or by shares.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-5">

          {/* Left: Expense form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-white p-6 shadow-sm lg:col-span-3"
          >
            <fieldset disabled={submitting}>

              {/* Group */}
              <label
                htmlFor="group"
                className="mb-2 block text-sm font-medium"
              >
                Group
              </label>

              <select
                id="group"
                value={groupId}
                onChange={(event) =>
                  handleGroupChange(event.target.value)
                }
                disabled={groupsLoading || groups.length === 0}
                className="w-full rounded-lg border border-gray-300 bg-white p-3 disabled:bg-gray-50"
              >
                <option value="">
                  {groupsLoading
                    ? "Loading groups..."
                    : groups.length === 0
                      ? "No groups yet"
                      : "Select a group"}
                </option>

                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </select>

              {groupsError && (
                <p className="mt-1 text-sm text-red-600">
                  {groupsError}
                </p>
              )}

              {!groupsLoading &&
                !groupsError &&
                groups.length === 0 && (
                  <p className="mt-1 text-sm text-gray-500">
                    <Link
                      to="/groups/create"
                      className="text-purple-600 hover:underline"
                    >
                      Create a group
                    </Link>{" "}
                    first.
                  </p>
                )}

              {/* Description */}
              <label
                htmlFor="description"
                className="mb-2 mt-4 block text-sm font-medium"
              >
                Description
              </label>

              <input
                id="description"
                type="text"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="e.g. Groceries"
                className="w-full rounded-lg border border-gray-300 p-3"
              />

              {/* Amount */}
              <label
                htmlFor="amount"
                className="mb-2 mt-4 block text-sm font-medium"
              >
                Amount (AUD)
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  $
                </span>

                <input
                  id="amount"
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  placeholder="0.00"
                  className="w-full rounded-lg border border-gray-300 p-3 pl-7"
                />
              </div>

              {/* Date + Category, side by side */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="date" className="mb-2 block text-sm font-medium">
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    value={date}
                    max={todayDateText()} // the calendar won't allow future days
                    onChange={(event) => setDate(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white p-3"
                  />
                </div>

                <div>
                  <label htmlFor="category" className="mb-2 block text-sm font-medium">
                    Category
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white p-3"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.icon} {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Paid by */}
              <label
                htmlFor="payer"
                className="mb-2 mt-4 block text-sm font-medium"
              >
                Paid by
              </label>

              <select
                id="payer"
                value={paidById}
                onChange={(event) =>
                  setPaidById(event.target.value)
                }
                disabled={
                  !groupId ||
                  membersLoading ||
                  members.length === 0
                }
                className="w-full rounded-lg border border-gray-300 bg-white p-3 disabled:bg-gray-50"
              >
                <option value="">
                  {!groupId
                    ? "Select a group first"
                    : membersLoading
                      ? "Loading members..."
                      : members.length === 0
                        ? "No members available"
                        : "Select who paid"}
                </option>

                {members.map((member) => (
                  <option
                    key={member.user.id}
                    value={member.user.id}
                  >
                    {member.user.name}
                  </option>
                ))}
              </select>

              {membersError && (
                <p className="mt-1 text-sm text-red-600">
                  {membersError}
                </p>
              )}

              {/* Split method */}
              <p className="mb-2 mt-4 text-sm font-medium">
                Split method
              </p>

              {/* Method switch */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SPLIT_METHODS.map((method) => (
                  <button
                    key={method.value}
                    type="button"
                    onClick={() => setSplitMethod(method.value)}
                    aria-pressed={splitMethod === method.value}
                    className={`rounded-lg border p-3 text-sm font-medium ${
                      splitMethod === method.value
                        ? "border-purple-600 bg-purple-50 text-purple-700"
                        : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {method.label}
                  </button>
                ))}
              </div>

              {/* Custom / percent / shares: one box per member */}
              {splitMethod !== "equal" && (
                <div className="mt-3 rounded-lg border border-gray-200 p-3">
                  {members.length === 0 ? (
                    <p className="text-sm text-gray-500">Select a group first.</p>
                  ) : (
                    <>
                      <ul className="space-y-2">
                        {members.map((member) => (
                          <li key={member.user.id} className="flex items-center gap-3">
                            <label
                              htmlFor={`split-${member.user.id}`}
                              className="flex-1 text-sm text-gray-700"
                            >
                              {member.user.name}
                            </label>

                            {/* For % and shares, show the dollar amount it works out to */}
                            {splitMethod !== "custom" && isValidAmount && (
                              <span className="text-sm text-gray-400">
                                ${centsToText(centsFor(member.user.id))}
                              </span>
                            )}

                            <div className="relative w-32">
                              {splitMethod === "custom" && (
                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                  $
                                </span>
                              )}
                              <input
                                id={`split-${member.user.id}`}
                                type="text"
                                inputMode="decimal"
                                placeholder={splitMethod === "custom" ? "0.00" : "0"}
                                value={inputs[member.user.id] ?? ""}
                                onChange={(event) =>
                                  // Copy the old object and change only this person
                                  setInputs((old) => ({
                                    ...old,
                                    [member.user.id]: event.target.value,
                                  }))
                                }
                                className={`w-full rounded-lg border border-gray-300 p-2 text-right ${
                                  splitMethod === "custom" ? "pl-7" : "pr-14"
                                }`}
                              />
                              {splitMethod !== "custom" && (
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                                  {splitMethod === "percent" ? "%" : "shares"}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>

                      {/* Live counter */}
                      {splitMethod === "custom" && (
                        <p
                          className={`mt-3 text-right text-sm font-medium ${
                            remainingCents === 0 && totalCents > 0 ? "text-green-600" : "text-red-500"
                          }`}
                        >
                          {!isValidAmount
                            ? "Enter the total amount first."
                            : remainingCents === 0
                              ? "✓ Adds up to the total"
                              : remainingCents > 0
                                ? `Remaining: $${centsToText(remainingCents)}`
                                : `Over by: $${centsToText(-remainingCents)}`}
                        </p>
                      )}

                      {splitMethod === "percent" && (
                        <p
                          className={`mt-3 text-right text-sm font-medium ${
                            percentLeft === 0 ? "text-green-600" : "text-red-500"
                          }`}
                        >
                          {percentLeft === 0
                            ? "✓ Adds up to 100%"
                            : percentLeft > 0
                              ? `${centsToText(percentLeft)}% left`
                              : `Over by ${centsToText(-percentLeft)}%`}
                        </p>
                      )}

                      {splitMethod === "shares" && (
                        <p className="mt-3 text-right text-sm font-medium text-gray-600">
                          {inputTotal === 0
                            ? "Give at least one person a share."
                            : `${centsToText(inputTotal).replace(/\.00$/, "")} shares in total`}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-gray-400">
                        {splitMethod === "shares"
                          ? "Example: 2 shares pays twice as much as 1 share. "
                          : ""}
                        Leave a box empty if that person is not part of this expense.
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Error message */}
              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={
                  submitting ||
                  groupsLoading ||
                  membersLoading ||
                  !groupId ||
                  members.length === 0
                }
                className="mt-6 w-full rounded-lg bg-purple-600 p-3 font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Add Expense"}
              </button>

            </fieldset>

            <Link
              to="/dashboard"
              className="mt-4 inline-block text-sm text-gray-600 hover:underline"
            >
              Back to Dashboard
            </Link>
          </form>

          {/* Right: Dynamic split preview */}
          <section className="h-fit rounded-xl bg-white p-6 shadow-sm lg:col-span-2">
            <h3 className="text-xl font-bold text-gray-900">
              Split Preview
            </h3>

            {!groupId ? (
              <p className="mt-4 text-sm text-gray-500">
                Select a group to see the split preview.
              </p>
            ) : membersLoading ? (
              <p className="mt-4 text-sm text-gray-500">
                Loading members...
              </p>
            ) : membersError ? (
              <p className="mt-4 text-sm text-red-600">
                {membersError}
              </p>
            ) : !isValidAmount || !payer ? (
              <p className="mt-4 text-sm text-gray-500">
                Enter a valid amount and select who paid.
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-gray-500">
                  {splitMethod === "equal"
                    ? `$${numericAmount.toFixed(2)} split equally between ${memberCount} members.`
                    : `$${numericAmount.toFixed(2)} split by ${
                        splitMethod === "custom"
                          ? "exact amounts"
                          : splitMethod === "percent"
                            ? "percentages"
                            : "shares"
                      }.`}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Paid by {payer.user.name}
                </p>

                <ul className="mt-4 divide-y divide-gray-100">
                  {splits.map((person) => (
                    <li
                      key={person.id}
                      className="flex items-center justify-between py-3"
                    >
                      <div>
                        <p className="font-medium text-gray-800">
                          {person.name}
                        </p>

                        <p
                          className={`text-xs ${
                            person.balance > 0
                              ? "text-green-600"
                              : person.balance < 0
                                ? "text-red-500"
                                : "text-gray-500"
                          }`}
                        >
                          {person.balance > 0
                            ? `Gets back $${person.balance.toFixed(2)}`
                            : person.balance < 0
                              ? `Owes $${Math.abs(person.balance).toFixed(2)}`
                              : "No outstanding balance"}
                        </p>
                      </div>

                      <p className="font-semibold text-gray-900">
                        ${person.share.toFixed(2)}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex justify-between border-t pt-4 font-semibold text-gray-900">
                  <span>Total</span>
                  <span>${numericAmount.toFixed(2)}</span>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default AddExpense;
