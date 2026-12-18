import { useState } from "react";
import api from "../api/axios";

export default function ReviewForm({ bookingId, onDone, onCancel }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      setError("Please select a star rating");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await api.post("/reviews", { bookingId, rating, comment });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-lg bg-gray-50 p-4">
      <p className="mb-2 text-sm font-medium">How was the service?</p>

      <div className="mb-3 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            className={`text-3xl leading-none ${
              n <= (hover || rating) ? "text-yellow-500" : "text-gray-300"
            }`}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        maxLength={500}
        className="input"
        placeholder="Write a short review (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      {error && <p className="error-box mt-3">{error}</p>}

      <div className="mt-3 flex gap-2">
        <button className="btn" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
        <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>
      </div>
    </form>
  );
}