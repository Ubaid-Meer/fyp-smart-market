export default function Stars({ value, className = "" }) {
  return (
    <span className={`text-yellow-500 ${className}`} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="text-gray-300">{"★".repeat(5 - value)}</span>
    </span>
  );
}