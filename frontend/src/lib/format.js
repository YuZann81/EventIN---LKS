const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

export function formatDate(value) {
  if (!value) return "-";
  return dateFormatter.format(new Date(value));
}

export function formatTime(value) {
  if (!value) return "-";
  return timeFormatter.format(new Date(value));
}

export function formatDateRange(start, end) {
  if (!start || !end) return "-";

  const startDate = new Date(start);
  const endDate = new Date(end);

  if (startDate.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) === endDate.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })) {
    return formatDate(start);
  }

  return `${formatDate(start)} — ${formatDate(end)}`;
}

const ASSET_BASE_URL = (import.meta.env.VITE_ASSET_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export function assetUrl(path) {
  if (!path) return null;

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${ASSET_BASE_URL}/${path.replace(/^\/+/, "")}`;
}
