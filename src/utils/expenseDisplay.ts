// Shared helpers for showing an expense's category and date.

// Same list as the backend's EXPENSE_CATEGORIES (value), plus a label and an icon
export const CATEGORIES = [
  { value: "food", label: "Food & Dining", icon: "🍔" },
  { value: "groceries", label: "Groceries", icon: "🛒" },
  { value: "rent", label: "Rent", icon: "🏠" },
  { value: "utilities", label: "Utilities", icon: "💡" },
  { value: "transport", label: "Transport", icon: "🚗" },
  { value: "travel", label: "Travel", icon: "✈️" },
  { value: "entertainment", label: "Entertainment", icon: "🎬" },
  { value: "shopping", label: "Shopping", icon: "🛍️" },
  { value: "health", label: "Health", icon: "💊" },
  { value: "other", label: "Other", icon: "📦" },
] as const;

// Find a category's label and icon ("other" if unknown)
export const categoryInfo = (value: string) =>
  CATEGORIES.find((category) => category.value === value) ?? CATEGORIES[CATEGORIES.length - 1];

// "2026-12-12T12:00:00.000Z" -> "12 Dec 2026"
// The backend saves the day at 12:00 UTC, so we format in UTC to always show that exact day.
export const formatExpenseDate = (spentAt: string) =>
  new Date(spentAt).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

// Today's date on THIS computer as "YYYY-MM-DD" (the format <input type="date"> uses).
// "en-CA" (Canada) happens to format dates as YYYY-MM-DD, using the local time zone.
export const todayDateText = () => new Date().toLocaleDateString("en-CA");
