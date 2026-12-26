import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import StatusBadge from "../../components/StatusBadge";
import { formatDate } from "../../utils/format";

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "verified", label: "Verified" },
  { key: "rejected", label: "Rejected" },
];

export default function AdminVerifications() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ profiles: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/verifications", { params: { status, page } });
      setData(res.data);
    } catch {
      setError("Could not load workers");
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const switchTab = (key) => {
    setStatus(key);
    setPage(1);
    setError("");
  };

  const decide = async (profile, newStatus) => {
    let reason = "";

    if (newStatus === "rejected") {
      const input = window.prompt("Reason for rejection (the worker will see this):", "");
      if (input === null) return;
      reason = input.trim();
      if (reason.length < 3) {
        setError("Please give a reason of at least 3 characters");
        return;
      }
    } else if (!window.confirm(`Approve ${profile.user?.name} as a verified worker?`)) {
      return;
    }

    setError("");
    setBusyId(profile._id);
    try {
      await api.patch(`/admin/workers/${profile._id}/verification`, {
        status: newStatus,
        reason,
      });
      if (data.profiles.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => switchTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              status === t.key
                ? "bg-gray-900 text-white"
                : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="error-box mb-4">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-gray-500">Loading...</p>
      ) : data.profiles.length === 0 ? (
        <div className="card py-12 text-center text-gray-600">
          No {status} workers.
        </div>
      ) : (
        <div className="space-y-4">
          {data.profiles.map((p) => (
            <div key={p._id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold">{p.user?.name}</h3>
                  <p className="text-sm text-gray-600">
                    {p.category} · {p.area ? `${p.area}, ` : ""}
                    {p.city}
                  </p>
                </div>
                <StatusBadge status={p.verificationStatus} />
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <Info label="CNIC" value={p.cnic} mono />
                <Info label="Phone" value={p.user?.phone} />
                <Info label="Email" value={p.user?.email} />
                <Info label="Rate" value={`PKR ${p.hourlyRate}/hr`} />
                <Info label="Experience" value={`${p.experienceYears} years`} />
                <Info label="Last updated" value={formatDate(p.updatedAt)} />
              </div>

              {p.skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.skills.map((s) => (
                    <span key={s} className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {p.bio && <p className="mt-3 text-sm text-gray-700">{p.bio}</p>}

              {p.verificationNote && (
                <p className="mt-3 text-sm text-red-700">
                  Rejection reason: {p.verificationNote}
                </p>
              )}
              {p.user && !p.user.isActive && (
                <p className="mt-3 text-sm text-red-700">This account is deactivated.</p>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                {p.verificationStatus !== "verified" && (
                  <button
                    className="btn px-3 py-1.5"
                    disabled={busyId === p._id}
                    onClick={() => decide(p, "verified")}
                  >
                    Approve
                  </button>
                )}
                {p.verificationStatus !== "rejected" && (
                  <button
                    className="btn-danger px-3 py-1.5"
                    disabled={busyId === p._id}
                    onClick={() => decide(p, "rejected")}
                  >
                    {p.verificationStatus === "verified" ? "Revoke" : "Reject"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}

function Info({ label, value, mono }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`font-medium text-gray-900 ${mono ? "font-mono" : ""}`}>{value || "—"}</p>
    </div>
  );
}