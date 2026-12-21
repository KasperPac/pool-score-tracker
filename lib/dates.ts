function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** The calendar day on the device, as YYYY-MM-DD: what "today" means to the player at the table. */
export function localDay(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The server's calendar day (UTC), as YYYY-MM-DD. */
export function utcDay(now: Date = new Date()): string {
  return `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;
}

/** "Sat 19 Dec" for a YYYY-MM-DD day. */
export function dayName(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
  const monthName = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1];
  return `${weekday} ${date} ${monthName}`;
}

/** "Today" when the day is the given today, else "Sat 19 Dec". */
export function dayLabel(day: string, today: string): string {
  return day === today ? "Today" : dayName(day);
}
