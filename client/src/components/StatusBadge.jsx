const styles = {
  // worker verification
  unverified: "bg-gray-100 text-gray-700",
  verified: "bg-green-100 text-green-800",
  // booking statuses
  pending: "bg-yellow-100 text-yellow-800",
  accepted: "bg-blue-100 text-blue-800",
  in_progress: "bg-indigo-100 text-indigo-800",
  completed: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-200 text-gray-700",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || styles.unverified
      }`}
    >
      {status.replace("_", " ")}
    </span>
  );
}