
import { API_BASE_URL } from "./api";

// Group data returned by the backend
export interface Group {
  id: string;
  name: string;
  createdAt: string;
  createdById: string;
  _count?: {
    members: number;
  };
}

// Member data returned after adding a user to a group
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

// Get all groups belonging to the logged-in user
export const fetchGroups = async (token: string): Promise<Group[]> => {
  const response = await fetch(`${API_BASE_URL}/groups`, {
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

// Create a group for the logged-in user
export const createGroup = async (
  name: string,
  token: string
): Promise<Group> => {
  const response = await fetch(`${API_BASE_URL}/groups`, {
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

// Add an existing registered user to a specific group
export const addGroupMember = async (
  groupId: string, //Identifies which group to add the member to
  email: string,
  token: string
): Promise<GroupMember> => {
  debugger;
    console.log( "eeeee")
  const response = await fetch(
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
