import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import CreateGroup from "./pages/CreateGroup";
import AddMember from "./pages/AddMember";
import AddExpense from "./pages/AddExpense";
import GroupDetails from "./pages/GroupDetails";
import Groups from "./pages/Groups";
import Expenses from "./pages/Expenses";
import EditExpense from "./pages/EditExpense";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Private pages: only open if logged in, otherwise go to /login */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/groups/create" element={<CreateGroup />} />
          <Route path="/groups/:groupId" element={<GroupDetails />} />
          <Route path="/groups/:groupId/add-member" element={<AddMember />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/expenses/create" element={<AddExpense />} />
          <Route path="/expenses/:expenseId/edit" element={<EditExpense />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
