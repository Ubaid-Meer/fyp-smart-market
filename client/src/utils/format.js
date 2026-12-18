const TZ = "Asia/Karachi";

export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

// Returns "YYYY-MM-DD" for today in Pakistan
export const todayInPakistan = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  });