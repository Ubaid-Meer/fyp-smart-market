import { NavLink, Outlet } from "react-router-dom";

const tabs = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/verifications", label: "Verifications" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/bookings", label: "Bookings" },
  { to: "/admin/reviews", label: "Reviews" },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto my-8 max-w-6xl px-4">
      <h1 className="mb-5 text-3xl font-bold">Admin Panel</h1>

      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `rounded-full px-4 py-1.5 text-sm font-medium ${
                isActive ? "bg-blue-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </div>

      <Outlet />
    </div>
  );
}