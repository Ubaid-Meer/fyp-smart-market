import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import WorkerProfile from "./pages/WorkerProfile";
import Workers from "./pages/Workers";
import WorkerDetail from "./pages/WorkerDetail";
import Bookings from "./pages/Bookings";
export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["worker"]}>
              <WorkerProfile />
            </ProtectedRoute>
          }
        />
        <Route
    path="/bookings"
    element={
    <ProtectedRoute roles={["client", "worker"]}>
      <Bookings />
    </ProtectedRoute>
  }
  />
        <Route path="/workers" element={<Workers />} />
        <Route path="/workers/:id" element={<WorkerDetail />} />
      </Routes>
    </>
  );
}