
import { API_BASE_URL, apiFetch } from "./api";

// Group data
export interface Group {
  id: string;
  name: string;
  createdAt: string;
  createdById: string;
  _count?: {
    members: number;
  };
}

// Group member data
export interface GroupMember {
  id: string;
  userId: string;
  groupId: string;
  joinedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

// Create expense request data
export interface CreateExpenseData {
  description: string;
  amount: number;
  paidById: string;
  // Optional custom split: exact amount per person, e.g. [{ userId, amount: "60.00" }]
  // Leave it out for an equal split.
  splits?: { userId: string; amount: string }[];
  date?: string;     // when it happened, "2026-12-12"
  category?: string; // "food", "rent", ...
}

// Get all groups
export const fetchGroups = async (
  token: string
): Promise<Group[]> => {
  const response = await apiFetch(`${API_BASE_URL}/groups`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch groups");
  }

  return data.groups;
};

// Create a group
export const createGroup = async (
  name: string,
  token: string
): Promise<Group> => {
  const response = await apiFetch(`${API_BASE_URL}/groups`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create group");
  }

  return data.group;
};

// Add a member to a group
export const addGroupMember = async (
  groupId: string,
  email: string,
  token: string
): Promise<GroupMember> => {
  const response = await apiFetch(
    `${API_BASE_URL}/groups/${groupId}/members`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to add member");
  }

  return data.member;
};

// Get members of a selected group
export const fetchGroupMembers = async (
  groupId: string,
  token: string
): Promise<GroupMember[]> => {
  const response = await apiFetch(
    `${API_BASE_URL}/groups/${groupId}/members`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch group members"
    );
  }

  return data.members;
};

// Create an expense
export const createExpense = async (
  groupId: string,
  expense: CreateExpenseData,
  token: string
) => {
  const response = await apiFetch(
    `${API_BASE_URL}/groups/${groupId}/expenses`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(expense),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create expense"
    );
  }

  return data.expense;
};

// One expense returned by GET /api/expenses/recent
export interface RecentExpense {
  id: string;
  description: string;
  amount: string; // the backend sends money as text, e.g. "212.00"
  createdAt: string;
  spentAt: string;  // when it happened
  category: string; // "food", "rent", ...
  group: { id: string; name: string };
  paidBy: { id: string; name: string; email: string };
}

// Get the latest expenses from all my groups (Dashboard)
export const fetchRecentExpenses = async (
  token: string
): Promise<RecentExpense[]> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses/recent`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch recent expenses");
  }

  return data.expenses;
};

// My balances returned by GET /api/expenses/balances
// Money comes as text, e.g. "106.00"
export interface Balances {
  groups: { groupId: string; balance: string }[];
  toPay: string;
  toReceive: string;
  netBalance: string;
}

// Get my balance in every group plus overall totals (Dashboard cards)
export const fetchBalances = async (token: string): Promise<Balances> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses/balances`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch balances");
  }

  return data;
};

// One expense returned by GET /api/groups/:groupId/expenses
export interface GroupExpense {
  id: string;
  description: string;
  amount: string; // e.g. "212.00"
  createdAt: string;
  spentAt: string;  // when it happened
  category: string; // "food", "rent", ...
  groupId: string;
  paidBy: { id: string; name: string; email: string };
  splits: {
    id: string;
    amount: string;
    user: { id: string; name: string; email: string };
  }[];
}

// One member's balance returned by GET /api/groups/:groupId/balances
export interface MemberBalance {
  user: { id: string; name: string; email: string };
  totalPaid: string;  // what they paid
  totalShare: string; // their share of all expenses
  balance: string;    // paid - share (positive = gets back, negative = owes)
}

// Get all expenses of one group (Group details page)
export const fetchGroupExpenses = async (
  groupId: string,
  token: string
): Promise<GroupExpense[]> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}/expenses`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch group expenses");
  }

  return data.expenses;
};

// Get every member's balance in one group (Group details page)
export const fetchGroupBalances = async (
  groupId: string,
  token: string
): Promise<MemberBalance[]> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}/balances`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch group balances");
  }

  return data.balances;
};

// Delete an expense (only the person who paid it)
// DELETE /api/expenses/:expenseId
export const deleteExpense = async (
  expenseId: string,
  token: string
): Promise<void> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses/${expenseId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete expense");
  }
};

// Get ALL expenses from all my groups, newest first ("View All" expenses page)
// GET /api/expenses — same shape as recent expenses
export const fetchAllExpenses = async (
  token: string
): Promise<RecentExpense[]> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch expenses");
  }

  return data.expenses;
};

// ---------------------------------------------------------------------------
// SETTLE UP
// ---------------------------------------------------------------------------

// One settle-up payment: fromUser paid toUser back
export interface Settlement {
  id: string;
  amount: string; // e.g. "106.00"
  createdAt: string;
  groupId: string;
  fromUser: { id: string; name: string; email: string };
  toUser: { id: string; name: string; email: string };
}

// I paid a member back  ->  POST /api/groups/:groupId/settlements
export const createSettlement = async (
  groupId: string,
  settlementData: { toUserId: string; amount: number },
  token: string
): Promise<Settlement> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}/settlements`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settlementData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to record payment");
  }

  return data.settlement;
};

// Payment history of one group  ->  GET /api/groups/:groupId/settlements
export const fetchGroupSettlements = async (
  groupId: string,
  token: string
): Promise<Settlement[]> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}/settlements`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch payments");
  }

  return data.settlements;
};

// Undo a payment (only the person who paid)
//   ->  DELETE /api/groups/:groupId/settlements/:settlementId
export const deleteSettlement = async (
  groupId: string,
  settlementId: string,
  token: string
): Promise<void> => {
  const response = await apiFetch(
    `${API_BASE_URL}/groups/${groupId}/settlements/${settlementId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete payment");
  }
};

// One expense (for the Edit page)  ->  GET /api/expenses/:expenseId
export const fetchExpense = async (
  expenseId: string,
  token: string
): Promise<GroupExpense> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses/${expenseId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch expense");
  }

  return data.expense;
};

// Edit an expense (only the payer)  ->  PUT /api/expenses/:expenseId
export const updateExpense = async (
  expenseId: string,
  expenseData: {
    description: string;
    amount: number;
    // Optional: new exact amount per person, e.g. [{ userId, amount: "60.00" }]
    splits?: { userId: string; amount: string }[];
    date?: string;     // "2026-12-12"
    category?: string; // "food", ...
  },
  token: string
): Promise<GroupExpense> => {
  const response = await apiFetch(`${API_BASE_URL}/expenses/${expenseId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(expenseData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update expense");
  }

  return data.expense;
};

// Rename a group (creator only)  ->  PATCH /api/groups/:groupId
export const renameGroup = async (
  groupId: string,
  name: string,
  token: string
): Promise<void> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to rename group");
  }
};

// Delete a group (creator only, everyone settled)  ->  DELETE /api/groups/:groupId
export const deleteGroup = async (groupId: string, token: string): Promise<void> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete group");
  }
};

// Remove a member, or leave the group (when userId is me)
//   ->  DELETE /api/groups/:groupId/members/:userId
export const removeGroupMember = async (
  groupId: string,
  userId: string,
  token: string
): Promise<void> => {
  const response = await apiFetch(`${API_BASE_URL}/groups/${groupId}/members/${userId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to remove member");
  }
};
