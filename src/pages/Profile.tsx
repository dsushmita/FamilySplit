import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import Navbar from "../components/Navbar";
import {
  changePassword,
  fetchProfile,
  updateProfileName,
  type Profile as ProfileData,
} from "../services/auth.service";

// My profile page  ->  /profile
function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // "Change name" form
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameMessage, setNameMessage] = useState(""); // success text
  const [nameError, setNameError] = useState("");

  // "Change password" form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Load my profile when the page opens
  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const token = sessionStorage.getItem("token");
        if (!token) {
          throw new Error("Please log in first.");
        }

        const data = await fetchProfile(token);

        if (active) {
          setProfile(data);
          setName(data.name); // fill the name box with my current name
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load profile.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  // Save a new name
  const handleSaveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNameMessage("");
    setNameError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError("Name is required.");
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setNameError("Please log in first.");
      return;
    }

    try {
      setSavingName(true);
      const updated = await updateProfileName(trimmedName, token);
      setProfile(updated);
      setName(updated.name);
      setNameMessage("Name updated.");
    } catch (err) {
      setNameError(err instanceof Error ? err.message : "Failed to update name.");
    } finally {
      setSavingName(false);
    }
  };

  // Change my password
  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    // Check in the browser first (the backend checks again)
    if (!currentPassword || !newPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }
    if (newPassword.length < 12 || newPassword.length > 72) {
      setPasswordError("New password must be between 12 and 72 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setPasswordError("Please log in first.");
      return;
    }

    try {
      setSavingPassword(true);
      await changePassword(currentPassword, newPassword, token);

      // Clear the boxes so the passwords don't stay on screen
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Password changed. Use your new password next time you log in.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const nameUnchanged = name.trim() === profile?.name;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link to="/dashboard" className="text-sm text-gray-600 hover:underline">
          ← Back to Dashboard
        </Link>

        <h2 className="mt-4 text-3xl font-bold text-gray-900">My Profile</h2>

        {loading ? (
          <p className="mt-6 text-gray-500">Loading profile...</p>
        ) : error || !profile ? (
          <p role="alert" className="mt-6 text-red-600">
            {error || "Profile not found."}
          </p>
        ) : (
          <>
            {/* Account info */}
            <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
              <div className="flex items-center gap-4">
                {/* First letter of my name as an avatar */}
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 text-2xl font-bold text-purple-700">
                  {profile.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-xl font-semibold text-gray-900">{profile.name}</p>
                  <p className="text-gray-600">{profile.email}</p>
                  <p className="text-sm text-gray-500">
                    Member since{" "}
                    {new Date(profile.createdAt).toLocaleDateString("en-AU", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </section>

            {/* Change name */}
            <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">Change name</h3>

              <form onSubmit={handleSaveName} className="mt-4 space-y-3">
                <input
                  type="text"
                  aria-label="Name"
                  value={name}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />

                {nameError && (
                  <p role="alert" className="text-sm text-red-600">{nameError}</p>
                )}
                {nameMessage && <p className="text-sm text-green-700">{nameMessage}</p>}

                <button
                  type="submit"
                  disabled={savingName || nameUnchanged}
                  className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingName ? "Saving..." : "Save name"}
                </button>
              </form>
            </section>

            {/* Change password */}
            <section className="mt-6 rounded-xl bg-white p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">Change password</h3>

              <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                <input
                  type="password"
                  placeholder="Current password"
                  aria-label="Current password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
                <input
                  type="password"
                  placeholder="New password (12–72 characters)"
                  aria-label="New password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  aria-label="Confirm new password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />

                {passwordError && (
                  <p role="alert" className="text-sm text-red-600">{passwordError}</p>
                )}
                {passwordMessage && <p className="text-sm text-green-700">{passwordMessage}</p>}

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingPassword ? "Changing..." : "Change password"}
                </button>
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Profile;
