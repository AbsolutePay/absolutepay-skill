# AbsolutePay agent skill

An installable **agent skill** that teaches your AI coding agent (Claude Code, Cursor, or any
SKILL.md-aware agent) how to integrate **AbsolutePay** — crypto checkouts, invoices, payouts,
subscriptions, deposits, gift cards, off-ramp, conversions, and webhooks — using the official SDKs
(Node / Python / Go) or the signed REST API.

Drop it into a project and your agent will scaffold the integration correctly and safely: server-side
keys, request signing, webhook verification, idempotent payouts, decimal-string amounts.

## Install

**Recommended — the standard [`skills`](https://github.com/vercel-labs/skills) CLI** (GitHub is the
registry; auto-detects Claude Code / Cursor / etc.):

```bash
npx skills add AbsolutePay/absolutepay-skill                       # into the detected agent(s)
npx skills add AbsolutePay/absolutepay-skill -g                    # global (~/.claude/skills)
npx skills add AbsolutePay/absolutepay-skill --agent claude-code cursor
```

**Full install (guarantees the `references/` folder) — straight from GitHub, no npm:**

```bash
npx github:AbsolutePay/absolutepay-skill                     # → ~/.claude/skills/absolutepay
npx github:AbsolutePay/absolutepay-skill --project --cursor  # → ./.claude/skills + a Cursor rule
npx github:AbsolutePay/absolutepay-skill --dir ./skills      # any custom skills dir
npx github:AbsolutePay/absolutepay-skill --print > absolutepay.md
```

Requires Node ≥ 18. Not published to npm — the registry is GitHub. `SKILL.md` is self-contained (all
three languages inline), so it's useful even if a manager copies only `SKILL.md`; the `references/`
folder adds the full per-endpoint API + SDK reference and deeper per-language code.

## What it installs

```
absolutepay/
├── SKILL.md                    # the skill your agent reads
└── references/
    ├── api-reference.md        # COMPLETE catalog: every endpoint ↔ Node/Python/Go SDK call
    ├── node.md                 # Node/TypeScript quickstart + core flows
    ├── python.md               # Python quickstart
    ├── go.md                   # Go quickstart
    ├── webhooks.md             # verify + handle webhooks (all 3 languages)
    └── rest-api.md             # signed REST API (when there's no SDK) + a reference signer
```

## Use it

- **Claude Code:** just ask — *"integrate AbsolutePay checkout into this app"* — the skill is picked up
  automatically and the agent follows it.
- **Cursor / others:** the skill is plain Markdown; point your agent at
  `absolutepay/SKILL.md` (and the `references/` folder), or install with `--cursor`.

## Links
- Docs & REST reference: https://docs.absolutepay.io
- SDKs: [`absolutepay`](https://www.npmjs.com/package/absolutepay) (npm) ·
  [`absolutepay`](https://pypi.org/project/absolutepay/) (PyPI) ·
  [`absolutepay-go`](https://pkg.go.dev/github.com/AbsolutePay/absolutepay-go)

## License
MIT
