import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import GroupCard from "../components/GroupCard";
import {
  fetchBalances,
  fetchGroups,
  type Balances,
  type Group,
} from "../services/group.service";
import { fetchCurrentUserId } from "../services/auth.service";

// "View All" groups page  ->  /groups
function Groups() {
  const navigate = useNavigate();

  const [groups, setGroups] = useState<Group[]>([]);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [currentUserId, setCurrentUserId] = useState(""); // to know which groups I created
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load groups and my balances when the page opens
  useEffect(() => {
    let active = true;

    const loadGroups = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in first.");
        }

        // Run the 3 requests at the same time
        const [groupsData, balancesData, userId] = await Promise.all([
          fetchGroups(token),        // GET /api/groups
          fetchBalances(token),      // GET /api/expenses/balances
          fetchCurrentUserId(token), // GET /api/profile
        ]);

        if (active) {
          setGroups(groupsData);
          setBalances(balancesData);
          setCurrentUserId(userId);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load groups.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadGroups();

    return () => {
      active = false;
    };
  }, []);

  // Find my balance in one group (0 if not found)
  const getGroupBalance = (groupId: string) => {
    const found = balances?.groups.find((group) => group.groupId === groupId);
    return Number(found?.balance ?? 0);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <Link to="/dashboard" className="text-sm text-gray-600 hover:underline">
          ← Back to Dashboard
        </Link>

        {/* Header */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">My Groups</h2>
            <p className="mt-2 text-gray-600">
              All the groups you belong to. Click a group to see its details.
            </p>
          </div>

          <Link
            to="/groups/create"
            className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-700"
          >
            + Create Group
          </Link>
        </div>

        {/* Group list */}
        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          {loading ? (
            <p className="text-gray-500">Loading groups...</p>
          ) : error ? (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          ) : groups.length === 0 ? (
            <p className="text-gray-500">No groups yet. Create your first group!</p>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <GroupCard
                  key={group.id}
                  name={group.name}
                  members={group._count?.members ?? 0}
                  balance={getGroupBalance(group.id)}
                  // Only the creator can add members, so only show the button to them
                  onAddMember={
                    group.createdById === currentUserId
                      ? () => navigate(`/groups/${group.id}/add-member`)
                      : undefined
                  }
                  onView={() => navigate(`/groups/${group.id}`)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Groups;
