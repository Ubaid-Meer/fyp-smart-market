import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import { formatDateTime, formatTime } from "../utils/format";
import ReviewForm from "../components/ReviewForm";
import Stars from "../components/Stars";
import { useNavigate } from "react-router-dom";
const TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Rejected" },
];
// Buttons each role sees for each booking status
const ACTIONS = {
  client: {
    pending: [{ label: "Cancel", status: "cancelled", askReason: true, danger: true }],
    accepted: [{ label: "Cancel", status: "cancelled", askReason: true, danger: true }],
  },
  worker: {
    pending: [
      { label: "Accept", status: "accepted" },
      { label: "Reject", status: "rejected", askReason: true, danger: true },
    ],
    accepted: [
      { label: "Start job", status: "in_progress" },
      { label: "Cancel", status: "cancelled", askReason: true, danger: true },
    ],
    in_progress: [{ label: "Mark completed", status: "completed" }],
  },
};

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [reviewingId, setReviewingId] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/bookings/mine");
      setBookings(data.bookings);
    } catch {
      setError("Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: bookings.length };
    bookings.forEach((b) => (c[b.status] = (c[b.status] || 0) + 1));
    return c;
  }, [bookings]);

  const visible = tab === "all" ? bookings : bookings.filter((b) => b.status === tab);

  const handleAction = async (booking, action) => {
    let reason = "";
    if (action.askReason) {
      const input = window.prompt(`${action.label} this booking. Reason (optional):`, "");
      if (input === null) return;
      reason = input;
    } else if (!window.confirm(`${action.label} this booking?`)) {
      return;
    }

    setError("");
    setBusyId(booking._id);
    try {
      await api.patch(`/bookings/${booking._id}/status`, { status: action.status, reason });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p className="mt-16 text-center text-gray-500">Loading...</p>;

  return (
    <div className="mx-auto my-8 max-w-4xl px-4">
      <h1 className="mb-6 text-3xl font-bold">My Bookings</h1>

      {error && <p className="error-box mb-4">{error}</p>}

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === t.key
              ? "bg-blue-600 text-white"
              : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
          >
            {t.label} ({counts[t.key] || 0})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card py-12 text-center text-gray-600">
          {user.role === "client" && ["accepted", "in_progress"].includes(b.status) && (
  <div className="mt-4">
    <button
      className="btn"
      onClick={() => navigate("/payment", { state: { booking: b } })}
    >
      Pay now
    </button>
  </div>
)}
          {bookings.length === 0 ? (
            user.role === "client" ? (
              <>
                You have no bookings yet.{" "}
                <Link to="/workers" className="text-blue-600 hover:underline">
                  Find a worker
                </Link>
              </>
            ) : (
              "No booking requests yet."
            )
          ) : (
            "No bookings in this category."
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((b) => {
            const other = user.role === "client" ? b.workerUser : b.client;
            const actions = ACTIONS[user.role]?.[b.status] || [];

            return (
              <div key={b._id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold">{other?.name || "Unknown user"}</h3>
                    <p className="text-sm text-gray-600">
                      {b.category} · {user.role === "client" ? "Worker" : "Client"}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <Info
                    label="When"
                    value={`${formatDateTime(b.startAt)} – ${formatTime(b.endAt)}`}
                  />
                  <Info label="Duration" value={`${b.durationHours} hour(s)`} />
                  <Info label="Address" value={b.address} />
                  <Info label="Estimated total" value={`PKR ${b.estimatedTotal}`} />
                  <Info label="Job details" value={b.description} className="sm:col-span-2" />
                  {other?.phone && (
                    <Info label="Phone" value={other.phone} />
                  )}
                  {b.statusReason && (
                    <Info label="Reason" value={b.statusReason} />
                  )}
                </div>

                {actions.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                    {actions.map((a) => (
                      <button
                        key={a.status}
                        disabled={busyId === b._id}
                        onClick={() => handleAction(b, a)}
                        className={`${a.danger ? "btn-danger" : "btn"} px-3 py-1.5`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}

                {user.role === "client" && b.status === "completed" && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    {b.review ? (
                      <div>
                        <p className="text-xs text-gray-500">Your review</p>
                        <Stars value={b.review.rating} />
                        {b.review.comment && (
                          <p className="mt-1 text-sm text-gray-700">{b.review.comment}</p>
                        )}
                      </div>
                    ) : reviewingId === b._id ? (
                      <ReviewForm
                        bookingId={b._id}
                        onCancel={() => setReviewingId(null)}
                        onDone={() => {
                          setReviewingId(null);
                          load();
                        }}
                      />
                    ) : (
                      <button onClick={() => setReviewingId(b._id)} className="btn">
                        Leave a review
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Info({ label, value, className = "" }) {
  return (
    <div className={className}>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-900">{value}</p>
    </div>
  );
}