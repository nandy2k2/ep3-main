const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit", hour12: true
});

export function formatTime12Hour(input) {
  if (!input || input === "-") return "-";
  const value = String(input);
  const time = value.match(/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/);
  if (time) return `${String(Number(time[1]) % 12 || 12).padStart(2,"0")}:${time[2]} ${Number(time[1]) < 12 ? "AM" : "PM"}`;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(typeof input === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value) ? value+"Z" : input);
  if (Number.isNaN(date.getTime())) return value;
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({type,value})=>[type,value]));
  return `${parts.day}-${parts.month}-${parts.year}${dateOnly ? "" : `, ${parts.hour}:${parts.minute} ${parts.dayPeriod.toUpperCase()}`}`;
}
