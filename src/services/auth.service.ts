import { API_BASE_URL, apiFetch } from "./api";

interface RegisterData {
  name: string;
  email: string;
  password: string;
}

// Define the information required to log in.
interface LoginData {
  email: string;
  password: string;
}

// Define the response returned by the backend.
interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export const registerUser = async (userData: RegisterData) => {
  //it receive userdata in object {name:sus, email"susmitadhital7gmail.com", password: "123456"}
  //and that is function get three parameter name email and password from register handlesubmit one
  // then it call api using fetch function that accept two paramater one is url and second is optional object that has method headers body
  //with method headers and body , it check these thing, if it have then it put thjaat on response and save thata data
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Registration failed");
  }
  return data;
};

// Send login details to the backend and return the JWT.
export const loginUser = async (
  userData: LoginData
): Promise<LoginResponse> => {
  const response =  await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

 const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Login failed.");
  }

  return data;
};

// Get the logged-in user's ID from the backend (GET /api/profile)
export const fetchCurrentUserId = async (token: string): Promise<string> => {
  const response = await apiFetch(`${API_BASE_URL}/profile`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch profile");
  }

  return data.userId;
};

// ---------- Profile page ----------

export interface Profile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

// Get my name, email and join date (GET /api/profile)
export const fetchProfile = async (token: string): Promise<Profile> => {
  const response = await apiFetch(`${API_BASE_URL}/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load profile");
  }

  return data.user;
};

// Change my name (PATCH /api/profile)
export const updateProfileName = async (name: string, token: string): Promise<Profile> => {
  const response = await apiFetch(`${API_BASE_URL}/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update name");
  }

  return data.user;
};

// Change my password (PUT /api/profile/password)
export const changePassword = async (
  currentPassword: string,
  newPassword: string,
  token: string
): Promise<void> => {
  const response = await apiFetch(`${API_BASE_URL}/profile/password`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to change password");
  }
};
