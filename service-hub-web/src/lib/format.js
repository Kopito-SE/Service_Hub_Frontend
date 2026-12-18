export const CATEGORIES = [
  { value: "salon", label: "Salon" },
  { value: "garage", label: "Garage" },
  { value: "cleaning", label: "Cleaning" },
  { value: "photography", label: "Photography" },
  { value: "consulting", label: "Consulting" },
  { value: "other", label: "Other" },
];

export const categoryLabel = (value) =>
  CATEGORIES.find((c) => c.value === value)?.label ?? "Other";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function formatKES(amount) {
  const n = Number(amount);
  if (Number.isNaN(n)) return "KES —";
  return `KES ${n.toLocaleString("en-KE", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDay(iso) {
  return new Date(iso).toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit" });
}

export function formatDuration(minutes) {
  const m = Number(minutes);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

export function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

/** Local date (YYYY-MM-DD) + time (HH:MM) -> ISO string with the right UTC instant. */
export function localToISO(date, time) {
  return new Date(`${date}T${time}`).toISOString();
}

export function todayISODate() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function timeOptions(from = 7, to = 20, step = 30) {
  const out = [];
  for (let m = from * 60; m <= to * 60; m += step) {
    const h = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    out.push(`${h}:${mm}`);
  }
  return out;
}

export function label12h(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Kenyan mobile -> 2547XXXXXXXX / 2541XXXXXXXX, or null when invalid. */
export function normalizePhone(value) {
  let n = String(value || "").replace(/\D/g, "");
  if (n.startsWith("0") && n.length === 10) n = "254" + n.slice(1);
  else if ((n.startsWith("7") || n.startsWith("1")) && n.length === 9) n = "254" + n;
  if (n.length === 12 && n.startsWith("254") && "17".includes(n[3])) return n;
  return null;
}

export function humanize(snake) {
  return String(snake || "")
    .replace(/[._]/g, " ")
    .replace(/\b\w/, (c) => c.toUpperCase());
}
