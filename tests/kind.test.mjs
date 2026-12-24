import { test } from "node:test";
import assert from "node:assert/strict";
import { kindOf } from "../src/lib/kind.js";

const cases = {
  // Recruiter questions that use suggestion or praise words stay questions.
  "What did he improve at BDO?": null,
  "Would you recommend him?": null,
  "Why should I consider him for a senior role?": null,
  "What feedback do clients give him?": null,
  "How do I improve my consistency?": null,
  "Tell me about his amazing projects": null,
  "Can he add value to a fintech team?": null,
  "What is MyDhira?": null,
  "thanks, but what is MyDhira?": null,
  "Can you show me his projects?": null,
  "Could you show me his resume?": null,
  "Can you include his certifications?": null,
  "Can you make a summary of his work?": null,
  "Who would be good to contact?": null,
  "Can you show me day 126?": null,
  // Greetings, thanks and suggestions are still noticed.
  "hello": "hello",
  "Hi Harshit!": "hello",
  "Thanks, great site": "thanks",
  "Loved the stepwell, amazing work": "thanks",
  "You should add a dark mode": "suggestion",
  "Why not add a blog?": "suggestion",
  "Could you add your resume as a PDF?": "suggestion",
  "Would be nice if the videos had captions": "suggestion",
  "I suggest a bigger font": "suggestion",
  "My feedback: the menu is hard to find": "suggestion",
  "Consider adding a projects filter": "suggestion",
};

for (const [text, kind] of Object.entries(cases)) {
  test(`${JSON.stringify(text)} is ${kind}`, () => assert.equal(kindOf(text), kind));
}
