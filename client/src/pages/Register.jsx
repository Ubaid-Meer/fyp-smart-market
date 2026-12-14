import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Field from "../components/Field";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "client",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card mx-auto my-12 max-w-md">
      <h2 className="mb-4 text-2xl font-bold">Create Account</h2>
      {error && <p className="error-box mb-4">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full Name">
          <input name="name" className="input" value={form.name}
            onChange={handleChange} required />
        </Field>

        <Field label="Email">
          <input type="email" name="email" className="input" value={form.email}
            onChange={handleChange} required />
        </Field>

        <Field label="Phone">
          <input name="phone" placeholder="03001234567" className="input"
            value={form.phone} onChange={handleChange} required />
        </Field>

        <Field label="Password">
          <input type="password" name="password" minLength={6} className="input"
            value={form.password} onChange={handleChange} required />
        </Field>

        <Field label="I want to">
          <select name="role" className="input" value={form.role}
            onChange={handleChange}>
            <option value="client">Hire/Need workers (Client)</option>
            <option value="worker">Service Provider (Worker)</option>
          </select>
        </Field>

        <button className="btn w-full" disabled={submitting}>
          {submitting ? "Creating..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        Already have an account?{" "}
        <Link to="/login" className="text-blue-600 hover:underline">Login</Link>
      </p>
    </div>
  );
}