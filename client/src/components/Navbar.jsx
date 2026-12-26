import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="flex items-center justify-between bg-white px-6 py-3 shadow-sm">
      <Link to="/" className="text-lg font-bold text-gray-900">
        Smart Labor Marketplace
      </Link>

      <div className="flex items-center gap-4 text-sm">
        <Link to="/workers" className="hover:text-blue-600 font-bold">Find Workers</Link>

        {user ? (
          <>
            <Link to="/dashboard" className="hover:text-blue-600 font-bold">Dashboard</Link>

            {(user.role === "client" || user.role === "worker") && (
              <Link to="/bookings" className="hover:text-blue-600 font-bold">My Bookings</Link>
            )}

            {user.role === "worker" && (
              <Link to="/profile" className="hover:text-blue-600 font-bold">My Profile</Link>
            )}
            {user.role === "admin" && (
  <Link to="/admin" className="hover:text-blue-600">Admin Panel</Link>
)}
            <span className="hidden text-gray-500 sm:inline">
              {user.name} ({user.role})
            </span>
            <button onClick={handleLogout} className="btn-outline font-semibold  ">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-blue-600">Login</Link>
            <Link to="/register" className="btn">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}