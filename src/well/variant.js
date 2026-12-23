// Which way of asking the well this visit uses: ?ask=swarm, ?ask=lift or ?ask=shout.
// Without it, the lamp. These are trial versions, side by side, until one is picked.
const pick = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("ask");
export const ASK = ["swarm", "lift", "shout"].includes(pick) ? pick : "lamp";
