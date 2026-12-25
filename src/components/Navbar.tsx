import { Link, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();

  // Logged in = we have a token saved (Login.tsx saves it)
  const isLoggedIn = Boolean(sessionStorage.getItem("token"));

  // Logout: delete the token, then go to the Login page.
  // replace: true -> the Back button can't return to the private page.
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  return (
    <nav className="bg-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">

        {/* App Logo */}
        <Link
          to="/dashboard"
          className="text-2xl font-bold text-purple-600"
        >
          FamilySplit
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-4">

          {isLoggedIn ? (
            <>
              <Link to="/dashboard" className="font-medium text-gray-700 hover:text-purple-600">
                Dashboard
              </Link>

              <Link to="/groups" className="font-medium text-gray-700 hover:text-purple-600">
                Groups
              </Link>

              <Link to="/expenses" className="font-medium text-gray-700 hover:text-purple-600">
                Expenses
              </Link>

              <Link to="/profile" className="font-medium text-gray-700 hover:text-purple-600">
                Profile
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
            >
              Login
            </Link>
          )}

        </div>
      </div>
    </nav>
  );
}

export default Navbar;
