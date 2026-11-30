# WrenXin.com

Personal portfolio for Wren Xin — a single static page listing selected works and contact information.

## What this is

- Pure static HTML + CSS. No build step, no runtime, no dependencies.
- Deployed at <https://wrenxin.com/> as static files behind nginx.
- Source of truth for page content is `index.html` itself.

## Structure

```
index.html              page structure, bilingual content, language switch
assets/style.css        all styling (light/dark, responsive)
assets/badges/*.svg     self-hosted badges (no overseas CDN at runtime)
scripts/deploy.sh       parameterized deploy helper (no credentials)
```

## Language

Chinese is the default. The `EN` button in the header switches to English and
stores the choice in `localStorage`. To translate a new block, wrap each
language in `<span lang="zh-CN">` / `<span lang="en">` inside a `.i18n` element.

## Badges

Badge SVGs are snapshots committed under `assets/badges/`. To refresh them,
re-download from the provider and commit the updated files. Keeping them local
avoids slow or blocked requests to GitHub / shields.io from mainland China.

## Adding a work entry

1. Copy an `<article class="work">` block in `index.html`.
2. Fill in: title + link, a `tag` label, a one-line description.
3. If the project exposes public badges, add them under `<p class="badges">` using the provider's badge URL — the numbers then update themselves.
4. Mark unfinished projects with `<span class="tag draft">in progress</span>`. Do not present a draft as a finished product.
5. Add a line to `CHANGELOG.md`.
6. Check the safety list below before committing.

## Before committing

- [ ] No internal paths, hostnames, IP addresses, or private project names.
- [ ] No sensitive values or account-state notes.
- [ ] Public name is consistently `Wren-Xin`.
- [ ] Work descriptions match what the public repository actually contains.
- [ ] The ICP number in the footer is correct and links to <https://beian.miit.gov.cn/>.
- [ ] Contact links use `dev@wrenxin.com` and the mailbox has been verified.
- [ ] Both language versions are filled in for any new text block.

## Deploy

`scripts/deploy.sh` reads the target host and path from environment variables. Set `DEPLOY_HOST` and `DEPLOY_PATH` (and optionally `DEPLOY_PORT`, `DEPLOY_SSH_KEY`), then run the script. Credentials are never stored in this repository.

Before each publish, the script copies the current remote `index.html` to `DEPLOY_ARCHIVE_PATH` (default `/root/site-backups/wrenxin.com`) with a timestamp. Archived versions live outside webroot and are never served over HTTP.

## License

The site content is personal portfolio material. Code in this repository is released under MIT (see LICENSE).
