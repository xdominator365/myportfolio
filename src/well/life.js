// The words on the site. Edit freely: everything here is plain data.
// Jobs, projects, certificates and contact details still live in src/data/content.js.
import rows from "./days.json";

// One row per day of the 365 Days Consistency Challenge, taken from the public
// YouTube channel @xdominator365: [day, date posted, video id, the line posted that day].
export const days = rows.map(([n, date, video, line]) => ({ n, date, video, line }));

// Chapters of the descent. `from` is the first day a note applies to.
export const chapters = [
  { from: 1, note: "I accepted a challenge: train six days, rest on Sunday, post every session. For the first 42 days I had nothing else to say." },
  { from: 43, note: "On 1 January 2024 I left a line with the video for the first time. It was from the Gita. After that, almost every day got one." },
  { from: 91, note: "By now it had stopped being motivation. It was a habit." },
  {
    from: 126,
    note: "On the Sunday between day 126 and day 127, I posted the first time I ever lifted 180 kg.",
    film: { video: "cvB3rLcfkO0", label: "Watch the 180 kg lift" },
  },
  { from: 128, note: "Then the lines dry up. On 25 of these days, where the motivation should go, I wrote that it was not needed." },
  { from: 191, note: "The words came back, about change, mistakes, time and fear." },
  { from: 328, note: "I also stayed pure vegetarian for the whole year. I wanted to see what happens when you follow the process naturally." },
  { from: 361, note: "The last week. Two words on day 361: dominate yourself." },
];

export const routine = [
  "Wake up early.",
  "Train, and film it.",
  "Come home and cook.",
  "Edit the video, schedule the post.",
  "Work a full day as a software engineer.",
  "Teach students of class 9 to 12.",
  "Read a book.",
  "Sleep by eleven, phone away from the bed.",
];

// Films shown on the page. The first is shown large. Add any YouTube id here.
export const films = [
  { video: "cvB3rLcfkO0", title: "180 kg for the first time", date: "2024-04-07" },
  { day: 1, title: "The first day" },
  { day: 91, title: "The day it became a habit" },
  { day: 271, title: "1.01 to the power of 365" },
  { day: 365, title: "The last day" },
];

// New posts to feature, newest first. Paste a link and a title and it appears on the page:
// { href: "https://www.instagram.com/reel/…", title: "Back under the bar", date: "2027-01-05" }
export const posts = [];

export const channels = {
  youtube: "https://www.youtube.com/@xdominator365",
  instagram: "https://www.instagram.com/xdominator365/",
};

// "Take a line with you": what a visitor is stuck on, and the days that answer it.
export const troubles = [
  { ask: "I can’t start", days: [49, 60, 319, 230, 215, 290] },
  { ask: "I want to quit", days: [114, 160, 92, 265, 333, 79] },
  { ask: "I’m afraid", days: [53, 86, 243, 334, 249] },
  { ask: "I failed", days: [67, 74, 201, 219, 301, 288] },
  { ask: "It’s boring", days: [134, 96, 207, 317, 258] },
  { ask: "It’s too slow", days: [144, 97, 98, 228, 307, 236] },
  { ask: "I’m distracted", days: [292, 286, 268, 350, 321] },
];

// TODO(human): a letter to whoever finds this page after you.
// 2 to 10 short paragraphs, in your own words. It appears near the end of the
// site as soon as there is one string in this list, and stays hidden until then.
export const letter = [];
