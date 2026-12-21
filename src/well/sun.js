// Where the sun stands over Delhi, to within about a degree.
const LAT = (28.61 * Math.PI) / 180;
const LON = 77.21;

export function sunOverDelhi(date = new Date()) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = ((357.529 + 0.98560028 * d) * Math.PI) / 180;
  const q = 280.459 + 0.98564736 * d;
  const l = ((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI) / 180;
  const e = (23.439 * Math.PI) / 180;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const h = ((gmst * 15 + LON) * Math.PI) / 180 - ra;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h));
  const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(LAT) - Math.sin(LAT) * Math.cos(h));
  return { altitude: (alt * 180) / Math.PI, azimuth: ((az * 180) / Math.PI + 360) % 360 };
}

export const hours = {
  now: { label: "Delhi, now" },
  dawn: { label: "Dawn", altitude: 14, azimuth: 105 },
  noon: { label: "Noon", altitude: 66, azimuth: 165 },
  dusk: { label: "Dusk", altitude: 9, azimuth: 262 },
  night: { label: "Night", altitude: -30, azimuth: 300 },
};

export const delhiClock = (date = new Date()) =>
  date.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
