
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createGroup } from "../services/group.service";

function CreateGroup() {
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    // Validate group name
    if (!groupName.trim()) {
      setError("Group name is required.");
      return;
    }

    // Retrieve JWT
    const token = sessionStorage.getItem("token");

    if (!token) {
      setError("Please log in first.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      // Send group name to backend
      await createGroup(groupName.trim(), token);

      // Navigate to Dashboard after success
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create group."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
        <h1 className="mb-6 text-2xl font-bold">
          Create New Group
        </h1>

        <form onSubmit={handleSubmit} noValidate>
          <label
            htmlFor="groupName"
            className="mb-2 block text-sm font-medium"
          >
            Group Name
          </label>

          <input
            id="groupName"
            type="text"
            value={groupName}
            onChange={(event) =>
              setGroupName(event.target.value)
            }
            placeholder="e.g. Family Expenses"
            className="w-full rounded-lg border border-gray-300 p-3"
          />

          {error && (
            <p className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-purple-600 p-3 font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Group"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateGroup;
