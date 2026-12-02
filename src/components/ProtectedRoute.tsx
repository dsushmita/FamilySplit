import { Navigate, Outlet } from "react-router-dom";

// A "guard" for private pages.
// Used in App.tsx around every page that needs a login.
//
//   token saved?  yes -> <Outlet /> shows the page that matched the URL
//                 no  -> go to /login instead
function ProtectedRoute() {
  const token = sessionStorage.getItem("token");

  if (!token) {
    // replace: true -> Back button won't loop back to the private page
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
