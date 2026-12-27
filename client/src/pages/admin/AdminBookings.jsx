import { useEffect, useState } from "react";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import StatusBadge from "../../components/StatusBadge";
import { formatDateTime } from "../../utils/format";

const TABS = ["all", "pending", "accepted", "in_progress", "completed", "rejected", "cancelled"];

export default function AdminBookings() {
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ bookings: [], total: 0, pages: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        setLoading(true);

        api
            .get("/admin/bookings", { params: { status: status === "all" ? "" : status, page } })
            .then((res) => {
                if (!cancelled) {
                    setData(res.data);
                    setError("");
                }
            })
            .catch(() => !cancelled && setError("Could not load bookings"))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
    }, [status, page]);

    const switchTab = (t) => {
        setStatus(t);
        setPage(1);
    };

    return (
        <div>
            <div className="mb-5 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <button
                        key={t}
                        onClick={() => switchTab(t)}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${status === t ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                    >
                        {t.replace("_", " ")}
                    </button>
                ))}
            </div>

            {error && <p className="error-box mb-4">{error}</p>}

            {loading ? (
                <p className="py-10 text-center text-gray-500">Loading...</p>
            ) : data.bookings.length === 0 ? (
                <div className="card py-12 text-center text-gray-600">No bookings found.</div>
            ) : (
                <>
                    <p className="mb-3 text-sm text-gray-600">{data.total} booking(s)</p>
                    <div className="card overflow-x-auto p-0">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Client</th>
                                    <th className="px-4 py-3">Worker</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">When</th>
                                    <th className="px-4 py-3">Total</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {data.bookings.map((b) => (
                                    <tr key={b._id}>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{b.client?.name || "—"}</p>
                                            <p className="text-xs text-gray-500">{b.client?.phone}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium">{b.workerUser?.name || "—"}</p>
                                            <p className="text-xs text-gray-500">{b.workerUser?.phone}</p>
                                        </td>
                                        <td className="px-4 py-3">{b.category}</td>
                                        <td className="whitespace-nowrap px-4 py-3">{formatDateTime(b.startAt)}</td>
                                        <td className="whitespace-nowrap px-4 py-3">PKR {b.estimatedTotal}</td>
                                        <td className="px-4 py-3">
                                            <StatusBadge status={b.status} />
                                            {b.statusReason && (
                                                <p className="mt-1 max-w-[180px] text-xs text-gray-500">{b.statusReason}</p>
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