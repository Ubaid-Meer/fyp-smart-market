import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import Field from "../components/Field";
import WorkerCard from "../components/WorkerCard";

const FILTER_KEYS = ["q", "category", "city", "minRate", "maxRate", "available", "verified", "sort"];

const emptyDraft = {
  q: "",
  category: "",
  city: "",
  minRate: "",
  maxRate: "",
  available: false,
  verified: false,
  sort: "rating",
};

export default function Workers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ workers: [], total: 0, page: 1, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Draft = what the user is typing; the URL = what is actually applied
  const [draft, setDraft] = useState(() => ({
    ...emptyDraft,
    ...Object.fromEntries(
      FILTER_KEYS.filter((k) => searchParams.get(k)).map((k) => [
        k,
        k === "available" || k === "verified" ? searchParams.get(k) === "true" : searchParams.get(k),
      ])
    ),
  }));

  useEffect(() => {
    api.get("/workers/categories").then((res) => setCategories(res.data.categories));
  }, []);

  const queryString = searchParams.toString();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get("/workers", { params: Object.fromEntries(searchParams) })
      .then((res) => !cancelled && setData(res.data))
      .catch(() => !cancelled && setError("Could not load workers"))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setDraft({ ...draft, [name]: type === "checkbox" ? checked : value });
  };

  const applyFilters = (e) => {
    e.preventDefault();
    const params = {};
    FILTER_KEYS.forEach((k) => {
      const v = draft[k];
      if (v === true) params[k] = "true";
      else if (v && v !== false) params[k] = v;
    });
    setSearchParams(params); // page resets to 1 automatically
  };

  const clearFilters = () => {
    setDraft(emptyDraft);
    setSearchParams({});
  };

  const goToPage = (p) => {
    const params = Object.fromEntries(searchParams);
    params.page = p;
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto my-8 max-w-6xl px-4">
      <h1 className="mb-6 text-3xl font-bold">Find a Worker</h1>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Filters */}
        <form onSubmit={applyFilters} className="card space-y-4 self-start lg:col-span-1">
          <Field label="Search">
            <input name="q" className="input" placeholder="e.g. wiring, solar"
              value={draft.q} onChange={handleChange} />
          </Field>

          <Field label="Category">
            <select name="category" className="input" value={draft.category} onChange={handleChange}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>

          <Field label="City">
            <input name="city" className="input" placeholder="Peshawar"
              value={draft.city} onChange={handleChange} />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Min rate">
              <input type="number" min="0" name="minRate" className="input"
                value={draft.minRate} onChange={handleChange} />
            </Field>
            <Field label="Max rate">
              <input type="number" min="0" name="maxRate" className="input"
                value={draft.maxRate} onChange={handleChange} />
            </Field>
          </div>

          <Field label="Sort by">
            <select name="sort" className="input" value={draft.sort} onChange={handleChange}>
              <option value="rating">Top rated</option>
              <option value="price_low">Price: low to high</option>
              <option value="price_high">Price: high to low</option>
              <option value="experience">Most experienced</option>
              <option value="newest">Newest</option>
            </select>
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="available" checked={draft.available}
              onChange={handleChange} className="h-4 w-4" />
            Available now
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="verified" checked={draft.verified}
              onChange={handleChange} className="h-4 w-4" />
            Verified only
          </label>

          <div className="flex gap-2">
            <button className="btn flex-1">Apply</button>
            <button type="button" onClick={clearFilters} className="btn-outline">Clear</button>
          </div>
        </form>

        {/* Results */}
        <div className="lg:col-span-3">
          {error && <p className="error-box mb-4">{error}</p>}

          {loading ? (
            <p className="py-16 text-center text-gray-500">Loading workers...</p>
          ) : data.workers.length === 0 ? (
            <div className="card py-12 text-center text-gray-600">
              No workers match your filters. Try widening your search.
            </div>
          ) : (
            <>
              <p className="mb-3 text-sm text-gray-600">
                {data.total} worker{data.total !== 1 && "s"} found
              </p>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.workers.map((w) => (
                  <WorkerCard key={w._id} worker={w} />
                ))}
              </div>

              {data.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-4">
                  <button className="btn-outline" disabled={data.page <= 1}
                    onClick={() => goToPage(data.page - 1)}>
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {data.page} of {data.pages}
                  </span>
                  <button className="btn-outline" disabled={data.page >= data.pages}
                    onClick={() => goToPage(data.page + 1)}>
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}