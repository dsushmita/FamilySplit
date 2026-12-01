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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/groups/create" element={<CreateGroup />} />
        <Route path="/groups/:groupId" element={<GroupDetails />} />
        <Route path="/groups/:groupId/add-member" element={<AddMember />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/expenses/create" element={<AddExpense />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
