// Base URL for the FamilySplit backend.
export const API_BASE_URL = "http://localhost:3001/api";

// fetch() for requests that need a login token.
// Works exactly like fetch, plus ONE extra rule:
//
//   backend says 401 (token missing / invalid / expired)
//     -> delete the old token
//     -> go to the Login page
//
// Don't use it for /auth/login or /auth/register:
// a wrong password also returns 401 there, and that must NOT log you out.
export const apiFetch = async (url: string, options?: RequestInit) => {
  const response = await fetch(url, options);

  if (response.status === 401) {
    sessionStorage.removeItem("token");
    // Full page load (not navigate) because services are not React components.
    // replace -> the Back button won't return to the broken page.
    window.location.replace("/login");
  }

  return response;
};
