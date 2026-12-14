import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Field from "../components/Field";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card mx-auto my-12 max-w-md">
      <h2 className="mb-4 text-2xl font-bold">Login</h2>
      {error && <p className="error-box mb-4">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email">
          <input type="email" className="input" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
        </Field>

        <Field label="Password">
          <input type="password" className="input" value={password}
            onChange={(e) => setPassword(e.target.value)} required />
        </Field>

        <button className="btn w-full" disabled={submitting}>
          {submitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        New here?{" "}
        <Link to="/register" className="text-blue-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}