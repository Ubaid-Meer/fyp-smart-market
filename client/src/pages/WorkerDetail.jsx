import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import BookingForm from "../components/BookingForm";
import Reviews from "../components/Reviews";
export default function WorkerDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    api
      .get(`/workers/${id}`)
      .then((res) => setWorker(res.data.profile))
      .catch((err) => setError(err.response?.data?.message || "Could not load worker"))
      .finally(() => setLoading(false));
  }, [id]);
  if (loading) return <p className="mt-16 text-center text-gray-500">Loading...</p>;

  if (error)
    return (
      <div className="mx-auto my-10 max-w-2xl px-4">
        <p className="error-box">{error}</p>
        <Link to="/workers" className="mt-4 inline-block text-blue-600 hover:underline">
          ← Back to workers
        </Link>
      </div>
    );

  return (
    <div className="mx-auto my-10 max-w-3xl px-4">
      <Link to="/workers" className="mb-4 inline-block text-sm text-blue-600 hover:underline">
        ← Back to workers
      </Link>

      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{worker.user.name}</h1>
            <p className="text-gray-600">{worker.category}</p>
          </div>
          <StatusBadge status={worker.verificationStatus} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Stat label="Rate" value={`PKR ${worker.hourlyRate}/hr`} />
          <Stat label="Experience" value={`${worker.experienceYears} years`} />
          <Stat
            label="Rating"
            value={
              worker.ratingCount > 0
                ? `★ ${worker.ratingAverage.toFixed(1)} (${worker.ratingCount})`
                : "No reviews yet"
            }
          />
          <Stat
            label="Location"
            value={worker.area ? `${worker.area}, ${worker.city}` : worker.city}
          />
        </div>

        {worker.bio && (
          <div className="mt-6">
            <h2 className="mb-1 font-semibold">About</h2>
            <p className="text-gray-700">{worker.bio}</p>
          </div>
        )}

        {worker.skills.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-2 font-semibold">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {worker.skills.map((s) => (
                <span key={s} className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
    <Reviews workerId={worker._id} />
        <div className="mt-8 border-t border-gray-100 pt-5">
          <p
            className={`mb-3 text-sm font-medium ${
              worker.isAvailable ? "text-green-600" : "text-gray-500"
            }`}
          >
            {worker.isAvailable ? "● Available for bookings" : "● Currently unavailable"}
          </p>

          {!user ? (
            <Link to="/login" className="btn">Login to book this worker</Link>
         ) : user.role === "client" ? (
  !worker.isAvailable ? (
    <p className="text-sm text-gray-500">
      This worker is not accepting bookings right now.
    </p>
  ) : showForm ? (
    <BookingForm worker={worker} onCancel={() => setShowForm(false)} />
  ) : (
    <button className="btn" onClick={() => setShowForm(true)}>Book Now</button>
  )
) : (
            <p className="text-sm text-gray-500">Only client accounts can book workers.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-semibold text-gray-900">{value}</p>
    </div>
  );
}