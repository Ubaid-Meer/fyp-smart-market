import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Field from "./Field";
import { todayInPakistan } from "../utils/format";

export default function BookingForm({ worker, onCancel }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    date: "",
    time: "",
    durationHours: 2,
    address: "",
    description: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const total = worker.hourlyRate * Number(form.durationHours || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/bookings", {
        workerId: worker._id,
        ...form,
        durationHours: Number(form.durationHours),
      });
      navigate("/bookings");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <h2 className="text-lg font-semibold sm:col-span-3">Book {worker.user.name}</h2>

      {error && <p className="error-box sm:col-span-3">{error}</p>}

      <Field label="Date">
        <input type="date" name="date" min={todayInPakistan()} className="input"
          value={form.date} onChange={handleChange} required />
      </Field>

      <Field label="Start time">
        <input type="time" name="time" className="input"
          value={form.time} onChange={handleChange} required />
      </Field>

      <Field label="Duration (hours)">
        <input type="number" name="durationHours" min="1" max="12" className="input"
          value={form.durationHours} onChange={handleChange} required />
      </Field>

      <Field label="Address" className="sm:col-span-3">
        <input name="address" className="input" maxLength={200}
          placeholder="House no, street, area"
          value={form.address} onChange={handleChange} required />
      </Field>

      <Field label="What needs to be done?" className="sm:col-span-3">
        <textarea name="description" rows={3} maxLength={500} className="input"
          value={form.description} onChange={handleChange} required />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-3">
        <p className="text-sm text-gray-700">
          Estimated total: <strong>PKR {total}</strong>{" "}
          <span className="text-gray-500">(final amount is agreed with the worker)</span>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>
          <button className="btn" disabled={submitting}>
            {submitting ? "Sending..." : "Send Request"}
          </button>
        </div>
      </div>
    </form>
  );
}