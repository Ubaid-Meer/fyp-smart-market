import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";

function StatCard({ label, value, to, highlight }) {
  const body = (
    <div className={`card h-full ${highlight ? "ring-2 ring-yellow-400" : ""}`}>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function Breakdown({ title, rows }) {
  return (
    <div className="card">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <ul className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex justify-between">
            <span className="capitalize text-gray-600">{label.replace("_", " ")}</span>
            <span className="font-semibold">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => setError("Could not load statistics"));
  }, []);

  if (error) return <p className="error-box">{error}</p>;
  if (!stats) return <p className="py-10 text-center text-gray-500">Loading...</p>;

  const { users: u, workerVerification: v, reviews } = stats;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Clients" value={u.clients} />
        <StatCard label="Workers" value={u.workers} />
        <StatCard
          label="Pending verifications"
          value={v.pending}
          to="/admin/verifications"
          highlight={v.pending > 0}
        />
        <StatCard label="New users (7 days)" value={u.newThisWeek} />
        <StatCard label="Total bookings" value={stats.totalBookings} />
        <StatCard label="Completed jobs" value={stats.bookings.completed} />
        <StatCard
          label="Completed job value"
          value={`PKR ${stats.completedValue.toLocaleString()}`}
        />
        <StatCard
          label="Average rating"
          value={reviews.count ? `${reviews.average.toFixed(1)} ★ (${reviews.count})` : "No reviews"}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Breakdown title="Bookings by status" rows={Object.entries(stats.bookings)} />
        <Breakdown title="Worker verification" rows={Object.entries(v)} />
        <Breakdown
          title="Accounts"
          rows={[
            ["Clients", u.clients],
            ["Workers", u.workers],
            ["Admins", u.admins],
            ["Deactivated", u.inactive],
          ]}
        />
      </div>
    </div>
  );
}