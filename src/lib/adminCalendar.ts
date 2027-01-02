import type { Event } from "../types/index";

function escapeText(text: string) {
  return text.replace(/\\/g,"\\\\").replace(/\r?\n|\r/g,"\\n").replace(/([,;])/g,"\\$1");
}

function clock(text: string) {
  const m = /^(\d{1,2}):(\d\d)\s*(am|pm)?$/i.exec(text.trim());
  if (!m || Number(m[2]) > 59) return;
  let h = Number(m[1]);
  if (m[3]) {
    if (h < 1 || h > 12) return;
    h = h % 12 + (m[3].toLowerCase() === "pm" ? 12 : 0);
  }
  if (h > 23) return;
  return String(h).padStart(2, "0") + m[2] + "00";
}

export function buildIcsFile(event: Event, origin: string) {
  const date = event.date.replaceAll("-", "");
  const [start,end] = event.time.split(/\s*(?:[-–—]|to)\s*/i).map(clock);
  const link = event.clubRegistration ? origin + "/join?dashboard=1" : event.registrationLink;
  const details = [event.description,event.time,link && link !== "#" ? link : ""].filter(Boolean);
  const timestamp = new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
  return [
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Elite Club AIKTC//Event Calendar//EN",
    "BEGIN:VEVENT",`UID:${event.id}@elite.aiktc.ac.in`,`DTSTAMP:${timestamp}`,
    start ? `DTSTART;TZID=Asia/Kolkata:${date}T${start}` : `DTSTART;VALUE=DATE:${date}`,
    ...(start && end && end > start ? [`DTEND;TZID=Asia/Kolkata:${date}T${end}`] : []),
    "SUMMARY:" + escapeText(event.title),
    "DESCRIPTION:" + escapeText(details.join("\n")),
    "LOCATION:" + escapeText(event.venue || event.location || "AIKTC SOET, New Panvel"),
    "END:VEVENT","END:VCALENDAR","",
  ].join("\r\n");
}
