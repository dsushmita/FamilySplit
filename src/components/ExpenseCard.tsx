type ExpenseCardProps = {
  title: string;
  group: string;
  paidBy: string;
  amount: number;
  date: string;
  onEdit?: () => void;   // optional: only passed when the user is allowed to edit
  onDelete?: () => void; // optional: only passed when the user is allowed to delete
  deleting?: boolean;    // true while the delete request is running
};

function ExpenseCard({
  title,
  group,
  paidBy,
  amount,
  date,
  onEdit,
  onDelete,
  deleting = false,
}: ExpenseCardProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-gray-100 p-4">
      <div>
        <h4 className="font-semibold text-gray-800">
          {title}
        </h4>

        <p className="mt-1 text-sm text-gray-500">
          {group}
        </p>

        <p className="mt-1 text-xs text-gray-400">
          Paid by {paidBy} • {date}
        </p>
      </div>

      <div className="text-right">
        <p className="font-semibold text-gray-900">
          ${amount.toFixed(2)}
        </p>

        <div className="mt-2 flex justify-end gap-3">
          {/* Edit button only shows when onEdit is passed */}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="text-sm font-medium text-purple-600 hover:underline"
            >
              Edit
            </button>
          )}

          {/* Delete button only shows when onDelete is passed */}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              className="text-sm font-medium text-red-500 hover:underline disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExpenseCard;
