import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";

export default function WorkerCard({ worker }) {
  const initials = worker.user.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Link
      to={`/workers/${worker._id}`}
      className="card block transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-gray-900">{worker.user.name}</h3>
          <p className="text-sm text-gray-600">{worker.category}</p>
        </div>

        {worker.verificationStatus === "verified" && <StatusBadge status="verified" />}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
        <span>
          {worker.ratingCount > 0
            ? `★ ${worker.ratingAverage.toFixed(1)} (${worker.ratingCount})`
            : "No reviews yet"}
        </span>
        <span>{worker.experienceYears} yrs exp</span>
        <span>{worker.area ? `${worker.area}, ${worker.city}` : worker.city}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {worker.skills.slice(0, 3).map((s) => (
          <span key={s} className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
            {s}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="font-bold text-gray-900">
          PKR {worker.hourlyRate}
          <span className="text-sm font-normal text-gray-500">/hr</span>
        </span>
        <span
          className={`text-xs font-medium ${
            worker.isAvailable ? "text-green-600" : "text-gray-400"
          }`}
        >
          {worker.isAvailable ? "● Available" : "● Unavailable"}
        </span>
      </div>
    </Link>
  );
}