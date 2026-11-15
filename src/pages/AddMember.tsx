import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { addGroupMember } from "../services/group.service";

function AddMember() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("token");

    if (!token || !groupId) {
      setError("Authentication or group ID is missing.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter a member's email.");
      return;
    }

    try {
      setLoading(true);

      await addGroupMember(groupId, email, token);

      setSuccess("Member added successfully!");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-12 max-w-md rounded-xl bg-white p-6 shadow">
      <h1 className="mb-2 text-2xl font-bold">Add Member</h1>

      <p className="mb-6 text-sm text-gray-500">
        Enter the email address of a registered FamilySplit user.
      </p>

      <form onSubmit={handleSubmit}>
        <label className="mb-2 block text-sm font-medium">Member Email</label>

        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="example@gmail.com"
          required
          className="w-full rounded-lg border p-3"
        />

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        {success && <p className="mt-3 text-sm text-green-600">{success}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-lg bg-blue-600 p-3 text-white disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Member"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="mt-4 text-sm text-gray-600 hover:underline"
      >
        Back to Dashboard
      </button>
    </div>
  );
}

export default AddMember;
