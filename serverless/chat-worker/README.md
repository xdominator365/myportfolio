# Portfolio chat proxy (Cloudflare Worker)

Streams answers for the "Ask my portfolio" widget from **Cloudflare Workers AI**.
It costs nothing: there is no API key and no card. On the Workers Free plan, Workers AI
includes a daily free allowance, and past it requests fail instead of being billed. The
widget then answers from its offline notes for the rest of the day.

```
browser ──POST {messages}──▶ Worker ──stream──▶ Workers AI (free)
        ◀──── SSE {"t": "…"} ────┘
```

The Worker's knowledge comes from `https://xdominator365.github.io/myportfolio/chat-context.json`,
which `npm run build` generates from the site's own data. Update the site and the bot
learns it on the next deploy (cached for 10 minutes), so there's nothing to keep in sync.

## Deploy (about 5 minutes, free)

```bash
cd serverless/chat-worker
npm install
npx wrangler login                          # free Cloudflare account, no card needed
npx wrangler kv namespace create LIMITS     # optional: durable daily caps → paste id into wrangler.toml
npx wrangler deploy                         # prints https://portfolio-chat.<you>.workers.dev
```

Keep the Cloudflare account on the **Free plan**. That is what makes "past the allowance"
fail instead of bill. The Paid plan would bill overage, so before ever moving to it, bind
the `LIMITS` KV namespace (above) so the daily caps hold across all Worker instances.

Check that the model answers before you connect the site. Replace the address with yours:

```bash
curl -N -X POST https://portfolio-chat.<you>.workers.dev \
  -H "Origin: https://xdominator365.github.io" -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Where does Harshit work?"}]}'
```

You should see several `data: {"t":"…"}` lines with words in them, then `data: {"done":true}`.
If you only see `data: {"error":"busy"}`, run `npx wrangler tail` in another terminal, send
the request again, and read the error (for example a retired model or a new stream format).

Then in the GitHub repo, go to **Settings → Secrets and variables → Actions → Variables**,
add `CHAT_ENDPOINT` = the Worker URL, and re-run the deploy workflow. The widget
switches from offline mode to live answers.

## "Ask the well" (the Dominator's version)

The same Worker answers the well: the question box at the bottom of the stepwell, and the
lamp ("Ask the well" in the top bar), which can be asked from anywhere on that page. The browser sends
`{"mode":"well","days":[126,127],"messages":[…]}`, with up to 12 day numbers it found in the
record. The Worker reads those days from `well-days.json` (the build writes it beside
`chat-context.json`, along with the words of each section of the page, rendered from the real
components), so a visitor can't hand the AI made-up days or text. Well answers are capped at
220 tokens. Both features share the same free daily allowance and limits. After pulling this
change, deploy the site first and then run `npx wrangler deploy` (the Worker reads the live
`well-days.json`). Until the Worker is deployed it answers well questions like site-chat
questions, without the day record, so deploy it right after the site.

## Guard rails

| Control | Default | Where |
|---|---|---|
| Origin allow-list | github.io + localhost | `ALLOWED_ORIGINS` |
| Question length | 500 chars | `MAX_QUESTION_CHARS` |
| History sent | last 8 turns | `MAX_TURNS` |
| Answer length | 512 tokens max | `MAX_TOKENS` |
| Per visitor (IP) | 20 / day | `PER_IP_DAILY` |
| Whole site | 250 / day | `GLOBAL_DAILY` |
| Per browser session | 10 questions | widget |

Nothing is billed, so these limits only share the free daily allowance fairly between
visitors. Without the `LIMITS` KV namespace the counters are per Worker instance; abuse
can then use up the day's allowance sooner, and the widget falls back to offline mode
until it resets (00:00 UTC). It can never cost money.

Model: `MODEL` in `wrangler.toml` (default `@cf/google/gemma-4-26b-a4b-it`, a small model
that Cloudflare lists as available on the Workers Free plan). Its reasoning step is turned off,
so all 512 tokens go to the answer. Cloudflare retires models from time to time, and some now
need the Paid plan: if you change `MODEL`, check the model's page and the Workers AI changelog
first. A retired or Paid-only model fails, and the widget falls back to offline answers.

## Local dev

```bash
npm run dev    # http://localhost:8787 (Workers AI runs remotely, so it needs `wrangler login`)
npm run typecheck
```

## Visit alerts and contact messages (`/notify`)

Since mid-December 2026 ntfy.sh refuses publishes from other websites' pages: any request
with an `Origin` header gets HTTP 403 `{"error":"blocked"}`. So the site no longer talks to
ntfy.sh. It posts `{"kind":"visit"|"event"|"message","title","message","email?","click?"}` to
this Worker's `/notify`, and the Worker publishes to ntfy.sh with the topic for that kind.

The topics are **secrets**, never `[vars]`: this repo is public, and anyone who knows a topic
can read it and post to it. The old topics were public (in the site's JS and in git history),
so use new random ones. `.dev.vars` (git-ignored) holds them as `NTFY_VISITS=…` and
`NTFY_MESSAGES=…`:

```bash
cd serverless/chat-worker
npx wrangler secret bulk .dev.vars          # uploads NTFY_VISITS and NTFY_MESSAGES
npx wrangler deploy
```

Then subscribe to the two new topics in the ntfy app and unsubscribe from the old ones.
Without the secrets, `/notify` answers 503 and nothing is sent.

Optional, recommended: ntfy.sh limits anonymous publishes per IP, and Workers share outgoing
IPs with many others, so alerts can hit 429. A free ntfy.sh account fixes that: create an
access token there and run `npx wrangler secret put NTFY_TOKEN`.

Limits: same origin allow-list as the chat, `NOTIFY_PER_IP_DAILY` (30) per visitor for each
kind, and `NOTIFY_GLOBAL_DAILY` (300) for the whole site, again for each kind. A failed ntfy publish is logged
(`npx wrangler tail`). The site and the Worker can be deployed in either order.
