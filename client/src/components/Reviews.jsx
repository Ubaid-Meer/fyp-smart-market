import { useEffect, useState } from "react";
import api from "../api/axios";
import Stars from "./Stars";
import { formatDate } from "../utils/format";

export default function Reviews({ workerId }) {
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .get(`/workers/${workerId}/reviews`, { params: { page } })
      .then((res) => {
        if (cancelled) return;
        setReviews((prev) => (page === 1 ? res.data.reviews : [...prev, ...res.data.reviews]));
        setPages(res.data.pages);
        setTotal(res.data.total);
      })
      .catch(() => !cancelled && setError("Could not load reviews"))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [workerId, page]);

  return (
    <div className="mt-8 border-t border-gray-100 pt-6">
      <h2 className="mb-3 font-semibold">Reviews ({total})</h2>

      {error && <p className="error-box">{error}</p>}

      {!loading && !error && reviews.length === 0 && (
        <p className="text-sm text-gray-500">No reviews yet.</p>
      )}

      <div className="space-y-4">
        {reviews.map((r) => (
          <div key={r._id} className="rounded-lg bg-gray-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Stars value={r.rating} />
                <span className="text-sm font-medium">{r.clientName}</span>
              </div>
              <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span>
            </div>
            {r.comment && <p className="mt-2 text-sm text-gray-700">{r.comment}</p>}
          </div>
        ))}
      </div>

      {loading && <p className="mt-3 text-sm text-gray-500">Loading...</p>}

      {!loading && page < pages && (
        <button onClick={() => setPage(page + 1)} className="btn-outline mt-4">
          Load more reviews
        </button>
      )}
    </div>
  );
}