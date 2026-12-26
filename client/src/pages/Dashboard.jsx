import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [checked, setChecked] = useState(user.role !== "worker");

  useEffect(() => {
    if (user.role !== "worker") return;
    api
      .get("/workers/me/profile")
      .then((res) => setProfile(res.data.profile))
      .finally(() => setChecked(true));
  }, [user.role]);

  return (
    <div className="mx-auto my-10 max-w-3xl space-y-6 px-4">
      <div className="card">
        <h2 className="text-2xl font-bold">Welcome, {user.name}</h2>
        <p className="mt-1 text-gray-600">
          Logged in as <strong>{user.role}</strong>
        </p>
      </div>

      {user.role === "client" && (
  <div className="card">
    <h3 className="mb-2 text-lg font-semibold">Need help with a job?</h3>
    <p className="mb-4 text-gray-600">Search verified workers near you.</p>
    <Link to="/workers" className="btn">Find Workers</Link>
  </div>
)}

     {user.role === "admin" && (
  <div className="card">
    <h3 className="mb-2 text-lg font-semibold">Platform management</h3>
    <p className="mb-4 text-gray-600">
      Verify workers, manage users, and moderate reviews.
    </p>
    <Link to="/admin" className="btn">Open Admin Panel</Link>
  </div>
)}

      {user.role === "worker" && checked && (
        <div className="card">
          {!profile ? (
            <>
              <h3 className="mb-2 text-lg font-semibold">Complete your profile</h3>
              <p className="mb-4 text-gray-600">
                Clients can only find you after you add your skills and rate.
              </p>
              <Link to="/profile" className="btn">Create Profile</Link>
            </>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Your profile</h3>
                <StatusBadge status={profile.verificationStatus} />
              </div>
              <p className="text-gray-700">
                {profile.category} · PKR {profile.hourlyRate}/hr ·{" "}
                {profile.isAvailable ? "Available" : "Unavailable"}
              </p>
              <Link to="/profile" className="btn-outline mt-4">Edit Profile</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}