import { useEffect, useState } from "react";
import api from "../../api/axios";
import Field from "../../components/Field";
import Pagination from "../../components/Pagination";
import { formatDate } from "../../utils/format";

const emptyFilters = { q: "", role: "", active: "" };

const roleStyles = {
  client: "bg-blue-100 text-blue-800",
  worker: "bg-indigo-100 text-indigo-800",
  admin: "bg-purple-100 text-purple-800",
};

export default function AdminUsers() {
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ users: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .get("/admin/users", { params: { ...filters, page } })
      .then((res) => {
        if (!cancelled) {
          setData(res.data);
          setError("");
        }
      })
      .catch(() => !cancelled && setError("Could not load users"))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [filters, page]);

  const handleChange = (e) => setDraft({ ...draft, [e.target.name]: e.target.value });

  const applyFilters = (e) => {
    e.preventDefault();
    setFilters(draft);
    setPage(1);
  };

  const clearFilters = () => {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  };

  const toggleActive = async (user) => {
    const action = user.isActive ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) return;

    setError("");
    setBusyId(user._id);
    try {
      const res = await api.patch(`/admin/users/${user._id}/active`, {
        isActive: !user.isActive,
      });
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u._id === user._id ? res.data.user : u)),
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <form onSubmit={applyFilters} className="card mb-5 grid gap-4 sm:grid-cols-4">
        <Field label="Search" className="sm:col-span-2">
          <input name="q" className="input" placeholder="Name, email or phone"
            value={draft.q} onChange={handleChange} />
        </Field>

        <Field label="Role">
          <select name="role" className="input" value={draft.role} onChange={handleChange}>
            <option value="">All roles</option>
            <option value="client">Client</option>
            <option value="worker">Worker</option>
            <option value="admin">Admin</option>
          </select>
        </Field>

        <Field label="Status">
          <select name="active" className="input" value={draft.active} onChange={handleChange}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Deactivated</option>
          </select>
        </Field>

        <div className="flex gap-2 sm:col-span-4">
          <button className="btn">Apply</button>
          <button type="button" onClick={clearFilters} className="btn-outline">Clear</button>
        </div>
      </form>

      {error && <p className="error-box mb-4">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-gray-500">Loading...</p>
      ) : data.users.length === 0 ? (
        <div className="card py-12 text-center text-gray-600">No users found.</div>
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-600">{data.total} user(s)</p>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3">{u.email}</td>
                    <td className="px-4 py-3">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${roleStyles[u.role]}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={u.isActive ? "text-green-600" : "text-red-600"}>
                        {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== "admin" && (
                        <button
                          disabled={busyId === u._id}
                          onClick={() => toggleActive(u)}
                          className={`${u.isActive ? "btn-danger" : "btn"} px-3 py-1`}
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}