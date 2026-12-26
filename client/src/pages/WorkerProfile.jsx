import { useEffect, useState } from "react";
import api from "../api/axios";
import Field from "../components/Field";
import StatusBadge from "../components/StatusBadge";

const emptyForm = {
  category: "",
  skillsText: "",
  bio: "",
  hourlyRate: "",
  experienceYears: "",
  city: "Peshawar",
  area: "",
  cnic: "",
  isAvailable: true,
};

export default function WorkerProfile() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState("unverified");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [note,setNote]=useState("")
  useEffect(() => {
    Promise.all([api.get("/workers/categories"), api.get("/workers/me/profile")])
      .then(([catRes, profRes]) => {
        setCategories(catRes.data.categories);
        const p = profRes.data.profile;
        if (p) {
          setForm({
            category: p.category || "",
            skillsText: (p.skills || []).join(", "),
            bio: p.bio || "",
            hourlyRate: p.hourlyRate ?? "",
            experienceYears: p.experienceYears ?? "",
            city: p.city || "Peshawar",
            area: p.area || "",
            cnic: p.cnic || "",
            isAvailable: p.isAvailable,
          });
          setStatus(p.verificationStatus);
          setNote(p.verificationNote || "")
        }
      })
      .catch(() => setError("Could not load your profile"))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const payload = {
        category: form.category,
        skills: form.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        bio: form.bio,
        hourlyRate: Number(form.hourlyRate),
        experienceYears: Number(form.experienceYears || 0),
        city: form.city,
        area: form.area,
        cnic: form.cnic,
        isAvailable: form.isAvailable,
      };

      const { data } = await api.put("/workers/me/profile", payload);
      setStatus(data.profile.verificationStatus);
      setNote(data.profile.verificationNote || "");
      setSuccess("Profile saved successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };
  {status === "rejected" && (
  <p className="error-box mb-4">
    Your verification was rejected{note ? `: ${note}` : "."} Correct your details
    and save the profile to resubmit it for review.
  </p>
)}
  if (loading) return <p className="mt-16 text-center text-gray-500">Loading...</p>;

  return (
    <div className="mx-auto my-10 max-w-2xl px-4">
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">My Worker Profile</h2>
          <StatusBadge status={status} />
        </div>

        {error && <p className="error-box mb-4">{error}</p>}
        {success && <p className="success-box mb-4">{success}</p>}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Category">
            <select name="category" className="input" value={form.category}
              onChange={handleChange} required>
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>

          <Field label="Hourly Rate (PKR)">
            <input type="number" min="0" name="hourlyRate" className="input"
              value={form.hourlyRate} onChange={handleChange} required />
          </Field>

          <Field label="Skills" hint="Separate with commas, max 10" className="sm:col-span-2">
            <input name="skillsText" className="input"
              placeholder="House wiring, Fan installation, Solar"
              value={form.skillsText} onChange={handleChange} />
          </Field>

          <Field label="About you" className="sm:col-span-2">
            <textarea name="bio" rows={4} maxLength={500} className="input"
              value={form.bio} onChange={handleChange} />
          </Field>

          <Field label="Experience (years)">
            <input type="number" min="0" max="60" name="experienceYears"
              className="input" value={form.experienceYears} onChange={handleChange} />
          </Field>

          <Field label="City">
            <input name="city" className="input" value={form.city}
              onChange={handleChange} />
          </Field>

          <Field label="Area">
            <input name="area" placeholder="e.g. Hayatabad" className="input"
              value={form.area} onChange={handleChange} />
          </Field>

          <Field label="CNIC" hint="Format: 12345-1234567-1. Changing it sends it for admin review.">
            <input name="cnic" placeholder="17301-1234567-1" className="input"
              value={form.cnic} onChange={handleChange} />
          </Field>

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="isAvailable" checked={form.isAvailable}
              onChange={handleChange} className="h-4 w-4" />
            I am currently available for new bookings
          </label>

          <button className="btn sm:col-span-2" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}