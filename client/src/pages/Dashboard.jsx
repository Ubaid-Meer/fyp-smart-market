import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  const messages = {
    client: "Soon you will be able to search and book workers here.",
    worker: "Soon you will be able to manage your profile and bookings here.",
    admin: "Soon you will be able to manage the platform here.",
  };

  return (
    <div className="page">
      <h2>Welcome, {user.name}</h2>
      <p>Logged in as <strong>{user.role}</strong></p>
      <p>{messages[user.role]}</p>
    </div>
  );
}