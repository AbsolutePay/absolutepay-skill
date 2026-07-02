# AbsolutePay agent skill

An installable **agent skill** that teaches your AI coding agent (Claude Code, Cursor, or any
SKILL.md-aware agent) how to integrate **AbsolutePay** — crypto checkout, payouts, subscriptions,
invoices, gift cards, off-ramp, and webhooks — using the official SDKs (Node / Python / Go) or the
signed REST API.

Drop it into a project and your agent will scaffold the integration correctly and safely: server-side
keys, request signing, webhook verification, idempotent payouts, decimal-string amounts.

## Install

```bash
# Personal (Claude Code): ~/.claude/skills/absolutepay
npx absolutepay-skill

# Into a repo (committable): ./.claude/skills/absolutepay
npx absolutepay-skill --project

# Also emit a Cursor rule (.cursor/rules/absolutepay.mdc)
npx absolutepay-skill --project --cursor

# Any other agent — install to a custom dir, or pipe the skill:
npx absolutepay-skill --dir ./my-agent/skills
npx absolutepay-skill --print > absolutepay-skill.md
```

Requires Node ≥ 18. No global install needed — `npx` runs it.

## What it installs

```
absolutepay/
├── SKILL.md                    # the skill your agent reads
└── references/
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
