const styles = {
  unverified: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  verified: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || styles.unverified
      }`}
    >
      {status}
    </span>
  );
}