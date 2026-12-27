import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  ClipboardList,
  Hammer,
  Hourglass,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/format";

/* ---------------- look & feel per role ---------------- */

const themes = {
  client: {
    gradient: "from-blue-600 to-indigo-700",
    icon: Sparkles,
    tagline: "Find trusted workers near you and book them in minutes.",
  },
  worker: {
    gradient: "from-emerald-600 to-teal-700",
    icon: Hammer,
    tagline: "Manage your requests, build your reputation and grow your income.",
  },
  admin: {
    gradient: "from-slate-800 to-purple-800",
    icon: ShieldCheck,
    tagline: "Keep the marketplace safe, trusted and running smoothly.",
  },
};

const tones = {
  blue: "bg-blue-100 text-blue-600",
  green: "bg-green-100 text-green-600",
  yellow: "bg-yellow-100 text-yellow-600",
  purple: "bg-purple-100 text-purple-600",
  indigo: "bg-indigo-100 text-indigo-600",
  red: "bg-red-100 text-red-600",
};

const getGreeting = () => {
  const hour = Number(
    new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Karachi",
      hour: "numeric",
      hourCycle: "h23",
    })
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

/* ---------------- small building blocks ---------------- */

function CountUp({ value, prefix = "", duration = 800 }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (typeof value !== "number") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || value === 0) {
      setN(value);
      return;
    }

    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setN(Math.round(value * (1 - Math.pow(1 - t, 3)))); // ease-out
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  if (typeof value !== "number") return <>—</>;
  return (
    <>
      {prefix}
      {n.toLocaleString()}
    </>
  );
}

function Hero({ user }) {
  const theme = themes[user.role];
  const Icon = theme.icon;
  const firstName = user.name.split(" ")[0];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${theme.gradient} p-8 text-white shadow-lg motion-safe:animate-fade-up`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 motion-safe:animate-float" />
      <div
        className="pointer-events-none absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10 motion-safe:animate-float"
        style={{ animationDelay: "1.5s" }}
      />

      <div className="relative flex items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold capitalize">
            <Icon size={14} /> {user.role}
          </span>

          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            {getGreeting()}, {firstName}{" "}
            <span className="inline-block origin-[70%_70%] motion-safe:animate-wave">👋</span>
          </h1>

          <p className="mt-2 max-w-xl text-white/80">{theme.tagline}</p>
          <p className="mt-1 text-sm text-white/60">{formatDate(new Date().toISOString())}</p>
        </div>

        <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm sm:flex motion-safe:animate-float">
          <Icon size={48} />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, prefix, tone = "blue", delay = 0, highlight }) {
  return (
    <div
      className={`card flex items-center gap-4 transition hover:-translate-y-1 hover:shadow-lg motion-safe:animate-fade-up ${
        highlight ? "ring-2 ring-yellow-400" : ""
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">
          <CountUp value={value} prefix={prefix} />
        </p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function ActionCard({ to, icon: Icon, title, desc, tone = "blue", delay = 0 }) {
  return (
    <Link
      to={to}
      className="group card flex items-center gap-4 transition hover:-translate-y-1 hover:shadow-lg motion-safe:animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={24} />
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500">{desc}</p>
      </div>
      <ArrowRight
        size={20}
        className="text-gray-300 transition group-hover:translate-x-1 group-hover:text-blue-600"
      />
    </Link>
  );
}

/* ---------------- client ---------------- */

const steps = [
  { icon: Search, title: "1. Search", desc: "Filter workers by skill, price and rating." },
  { icon: CalendarCheck, title: "2. Book", desc: "Pick a date and time that suits you." },
  { icon: Star, title: "3. Review", desc: "Rate the job to help other clients." },
];

function ClientHome() {
  const [bookings, setBookings] = useState(null);

  useEffect(() => {
    api
      .get("/bookings/mine")
      .then((res) => setBookings(res.data.bookings))
      .catch(() => setBookings([]));
  }, []);

  const count = (fn) => (bookings ? bookings.filter(fn).length : undefined);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Hourglass}
          tone="yellow"
          label="Active bookings"
          value={count((b) => ["pending", "accepted", "in_progress"].includes(b.status))}
          delay={100}
        />
        <StatCard
          icon={CalendarCheck}
          tone="green"
          label="Completed jobs"
          value={count((b) => b.status === "completed")}
          delay={200}
        />
        <StatCard
          icon={Star}
          tone="purple"
          label="Awaiting your review"
          value={count((b) => b.status === "completed" && !b.review)}
          delay={300}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ActionCard
          to="/workers"
          icon={Search}
          title="Find a worker"
          desc="Browse electricians, plumbers, painters and more."
          delay={400}
        />
        <ActionCard
          to="/bookings"
          icon={ClipboardList}
          title="My bookings"
          desc="Track requests, payments and reviews."
          tone="indigo"
          delay={500}
        />
      </div>

      <div className="card motion-safe:animate-fade-up" style={{ animationDelay: "600ms" }}>
        <h2 className="mb-4 font-semibold text-gray-900">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Icon size={20} />
              </div>
              <div>
                <p className="font-medium text-gray-900">{title}</p>
                <p className="text-sm text-gray-500">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------------- worker ---------------- */

function WorkerHome() {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/workers/me/profile"), api.get("/bookings/mine")])
      .then(([p, b]) => {
        setProfile(p.data.profile);
        setBookings(b.data.bookings);
      })
      .catch(() => {
        setBookings([]);
        setError("Could not load some of your data");
      })
      .finally(() => setLoaded(true));
  }, []);

  const toggleAvailability = async () => {
    setToggling(true);
    setError("");
    try {
      const res = await api.put("/workers/me/profile", { isAvailable: !profile.isAvailable });
      setProfile(res.data.profile);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update availability");
    } finally {
      setToggling(false);
    }
  };

  const count = (fn) => (bookings ? bookings.filter(fn).length : undefined);
  const earned = bookings
    ? bookings.filter((b) => b.status === "completed").reduce((sum, b) => sum + b.estimatedTotal, 0)
    : undefined;

  return (
    <>
      {error && <p className="error-box">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Hourglass}
          tone="yellow"
          label="New requests"
          value={count((b) => b.status === "pending")}
          delay={100}
          highlight={count((b) => b.status === "pending") > 0}
        />
        <StatCard
          icon={CalendarCheck}
          tone="blue"
          label="Upcoming jobs"
          value={count((b) => ["accepted", "in_progress"].includes(b.status))}
          delay={200}
        />
        <StatCard
          icon={UserCheck}
          tone="green"
          label="Completed jobs"
          value={count((b) => b.status === "completed")}
          delay={300}
        />
        <StatCard
          icon={Wallet}
          tone="purple"
          label="Estimated earnings"
          prefix="PKR "
          value={earned}
          delay={400}
        />
      </div>

      {loaded && !profile && (
        <div className="card text-center motion-safe:animate-fade-up" style={{ animationDelay: "500ms" }}>
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 motion-safe:animate-float">
            <UserCog size={28} />
          </div>
          <h2 className="text-lg font-semibold">Complete your profile</h2>
          <p className="mx-auto mt-1 mb-5 max-w-md text-gray-600">
            Clients can only find you after you add your skills, rate and CNIC for verification.
          </p>
          <Link to="/profile" className="btn">Create Profile</Link>
        </div>
      )}

      {profile && (
        <div className="card motion-safe:animate-fade-up" style={{ animationDelay: "500ms" }}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Your profile</h2>
              <p className="mt-1 text-gray-700">
                {profile.category} · PKR {profile.hourlyRate}/hr ·{" "}
                {profile.ratingCount > 0
                  ? `★ ${profile.ratingAverage.toFixed(1)} (${profile.ratingCount})`
                  : "No reviews yet"}
              </p>
            </div>
            <StatusBadge status={profile.verificationStatus} />
          </div>

          {profile.verificationStatus === "pending" && (
            <p className="mt-3 text-sm text-yellow-700">
              Your CNIC is being reviewed by our team. This usually takes a short while.
            </p>
          )}
          {profile.verificationStatus === "rejected" && (
            <p className="mt-3 text-sm text-red-700">
              Your verification was rejected{profile.verificationNote ? `: ${profile.verificationNote}` : "."}{" "}
              <Link to="/profile" className="font-medium underline">Fix it here</Link>.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={profile.isAvailable}
                aria-label="Available for new bookings"
                disabled={toggling}
                onClick={toggleAvailability}
                className={`relative h-7 w-12 rounded-full transition-colors disabled:opacity-60 ${
                  profile.isAvailable ? "bg-green-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    profile.isAvailable ? "translate-x-5" : ""
                  }`}
                />
              </button>
              <span className={`text-sm font-medium ${profile.isAvailable ? "text-green-600" : "text-gray-500"}`}>
                {profile.isAvailable ? "Available for new bookings" : "Not accepting bookings"}
              </span>
            </div>
            <Link to="/profile" className="btn-outline">Edit Profile</Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ActionCard
          to="/bookings"
          icon={ClipboardList}
          title="Booking requests"
          desc="Accept jobs and track your schedule."
          tone="green"
          delay={600}
        />
        <ActionCard
          to="/profile"
          icon={UserCog}
          title="Edit my profile"
          desc="Update your skills, rate and details."
          tone="indigo"
          delay={700}
        />
      </div>
    </>
  );
}

/* ---------------- admin ---------------- */

function AdminHome() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => setError("Could not load platform statistics"));
  }, []);

  const pending = stats?.workerVerification.pending;

  return (
    <>
      {error && <p className="error-box">{error}</p>}

      {pending > 0 && (
        <Link
          to="/admin/verifications"
          className="flex items-center gap-3 rounded-xl border border-yellow-300 bg-yellow-50 p-4 text-yellow-900 transition hover:bg-yellow-100 motion-safe:animate-fade-up"
        >
          <ShieldCheck size={22} />
          <span className="flex-1 text-sm font-medium">
            {pending} worker{pending > 1 && "s"} waiting for verification
          </span>
          <ArrowRight size={18} />
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ShieldCheck}
          tone="yellow"
          label="Pending verifications"
          value={pending}
          delay={100}
          highlight={pending > 0}
        />
        <StatCard icon={Hammer} tone="green" label="Workers" value={stats?.users.workers} delay={200} />
        <StatCard icon={Users} tone="blue" label="Clients" value={stats?.users.clients} delay={300} />
        <StatCard icon={CalendarCheck} tone="purple" label="Total bookings" value={stats?.totalBookings} delay={400} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ActionCard
          to="/admin/verifications"
          icon={ShieldCheck}
          title="Verify workers"
          desc="Review CNICs and approve or reject."
          tone="yellow"
          delay={500}
        />
        <ActionCard
          to="/admin/users"
          icon={Users}
          title="Manage users"
          desc="Search, activate or deactivate accounts."
          tone="blue"
          delay={600}
        />
        <ActionCard
          to="/admin/bookings"
          icon={ClipboardList}
          title="All bookings"
          desc="Monitor every booking on the platform."
          tone="indigo"
          delay={700}
        />
        <ActionCard
          to="/admin/reviews"
          icon={MessageSquare}
          title="Moderate reviews"
          desc="Remove inappropriate reviews."
          tone="red"
          delay={800}
        />
      </div>
    </>
  );
}

/* ---------------- page ---------------- */

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="mx-auto my-8 max-w-5xl space-y-6 px-4">
      <Hero user={user} />
      {user.role === "client" && <ClientHome />}
      {user.role === "worker" && <WorkerHome />}
      {user.role === "admin" && <AdminHome />}
    </div>
  );
}