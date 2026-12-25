# AGENTS.md

`oneg-blood/oneg` hosts the static website for `oneg.dev` via GitHub Pages.

- Deployed directly from the `main` branch root.
- Uses a `CNAME` file for the custom domain and a `.nojekyll` file to bypass
  Jekyll processing.
- Zero build step: static files are served directly as committed.
- Public exposure: because GitHub Pages deploys the `main` root with
  `.nojekyll`, dotfiles and docs (including `.opencode/`, `.mwgrc`,
  `AGENTS.md`, and `README.md`) are publicly served on `oneg.dev`. Never store
  secrets in the repository.

## Web Apps (Modern Web Guidance)

- Load `.opencode/skills/modern-web-guidance/SKILL.md` before writing or
  modifying HTML, CSS, or client-side JS.
- Use `search` and `retrieve` during normal feature work. Use `legacy-scan`
  only for broad modernization or audit passes, for example:
  `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@1.0.5 legacy-scan . --json`
- Browser support baseline is `widely`, set in the root `.mwgrc`
  (`allowOriginTrials: false`, `allowVolatileFeatures: false`). Do not opt
  into origin trials or volatile features without explicit approval.
- Runtime prerequisite: Node.js >= 22.0.0.
- Privacy: always set `DISABLE_TELEMETRY=1` on every `modern-web-guidance`
  invocation to disable Google usage telemetry (Clearcut).
- Pinning: `modern-web-guidance` is pinned to `1.0.5` (upstream commit
  `f86bda736bdb4cf7391e097b74adb0c2c8b700d0`, skill version
  `2026_12_03-43a3eefc`) in both `AGENTS.md` and
  `.opencode/skills/modern-web-guidance/SKILL.md`. Do not use a floating
  `latest` tag.
- Maintenance: on refresh, bump both
  `.opencode/skills/modern-web-guidance/SKILL.md` and the `@<version>` pin in
  `AGENTS.md` and `SKILL.md` together. Re-apply both the `@<version>` pin and
  the `DISABLE_TELEMETRY=1` prefix on every command, because re-copying
  upstream drops both.
- License attribution: upstream `GoogleChrome/modern-web-guidance`, licensed
  `Apache-2.0` for software and `CC-BY-4.0` for guide docs.
