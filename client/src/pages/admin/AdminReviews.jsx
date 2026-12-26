import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import Pagination from "../../components/Pagination";
import Stars from "../../components/Stars";
import { formatDate } from "../../utils/format";

export default function AdminReviews() {
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ reviews: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/reviews", { params: { rating, page } });
      setData(res.data);
    } catch {
      setError("Could not load reviews");
    } finally {
      setLoading(false);
    }
  }, [rating, page]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (review) => {
    if (
      !window.confirm(
        "Delete this review permanently? The worker's rating will be recalculated."
      )
    ) {
      return;
    }

    setError("");
    setBusyId(review._id);
    try {
      await api.delete(`/admin/reviews/${review._id}`);
      if (data.reviews.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-5 max-w-xs">
        <label className="label">Filter by rating</label>
        <select
          className="input"
          value={rating}
          onChange={(e) => {
            setRating(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{n} star{n > 1 && "s"}</option>
          ))}
        </select>
      </div>

      {error && <p className="error-box mb-4">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-gray-500">Loading...</p>
      ) : data.reviews.length === 0 ? (
        <div className="card py-12 text-center text-gray-600">No reviews found.</div>
      ) : (
        <>
          <p className="mb-3 text-sm text-gray-600">{data.total} review(s)</p>
          <div className="space-y-4">
            {data.reviews.map((r) => (
              <div key={r._id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Stars value={r.rating} className="text-lg" />
                    <p className="mt-1 text-sm text-gray-600">
                      <strong>{r.client?.name || "Unknown"}</strong> reviewed{" "}
                      <strong>{r.workerUser?.name || "Unknown"}</strong>
                    </p>
                  </div>
                  <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span>
                </div>

                {r.comment ? (
                  <p className="mt-3 text-sm text-gray-700">{r.comment}</p>
                ) : (
                  <p className="mt-3 text-sm italic text-gray-400">No comment</p>
                )}

                <div className="mt-4 border-t border-gray-100 pt-3">
                  <button
                    disabled={busyId === r._id}
                    onClick={() => remove(r)}
                    className="btn-danger px-3 py-1.5"
                  >
                    Delete review
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Pagination page={page} pages={data.pages} onChange={setPage} />
    </div>
  );
}