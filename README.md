# AbsolutePay agent skill

An installable **agent skill** that teaches your AI coding agent (Claude Code, Cursor, or any
SKILL.md-aware agent) how to integrate **AbsolutePay** — crypto checkout, payouts, subscriptions,
invoices, gift cards, off-ramp, and webhooks — using the official SDKs (Node / Python / Go) or the
signed REST API.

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

**Fallback — the bundled installer** (also copies the `references/` folder; works offline):

```bash
npx github:AbsolutePay/absolutepay-skill            # straight from GitHub, no npm publish needed
npx absolutepay-skill                               # once published to npm → ~/.claude/skills/absolutepay
npx absolutepay-skill --project --cursor            # into ./.claude/skills + a Cursor rule
npx absolutepay-skill --dir ./my-agent/skills       # any custom skills dir
npx absolutepay-skill --print > absolutepay.md      # just print the SKILL.md
```

Requires Node ≥ 18. `SKILL.md` is self-contained (all three languages inline), so it works even if a
manager installs only the `SKILL.md`; the `references/` folder adds deeper per-language code.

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
