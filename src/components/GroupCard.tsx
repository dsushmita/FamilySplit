type GroupCardProps = {
  name: string;
  members: number;
  balance: number;
  onAddMember?: () => void; // optional: only passed for the group creator
  onView: () => void; // open the Group details page
};

function GroupCard({ name, members, balance, onAddMember, onView }: GroupCardProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-gray-100 p-4">
      <div>
        {/* Click the group name to open its details page */}
        <button
          type="button"
          onClick={onView}
          className="font-semibold text-gray-800 hover:text-purple-600 hover:underline"
        >
          {name}
        </button>

        <p className="mt-1 text-sm text-gray-500">{members} members</p>
        {/* Only show the button when onAddMember was passed */}
        {onAddMember && (
          <button
            type="button"
            onClick={onAddMember}
            className="mt-2 text-sm font-medium text-blue-600 hover:underline"
          >
            + Add Member
          </button>
        )}
      </div>

      <p
        className={`font-semibold ${
          balance >= 0 ? "text-green-600" : "text-red-500"
        }`}
      >
        {balance >= 0 ? "+" : "-"}$ {Math.abs(balance).toFixed(2)}
      </p>
    </div>
  );
}

export default GroupCard;
