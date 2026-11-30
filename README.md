# WrenXin.com

Personal portfolio for Wren Xin — a single static page listing selected works and contact information.

## What this is

- Pure static HTML + CSS. No build step, no runtime, no dependencies.
- Live at <https://wrenxin.com/>.
- Page content lives in `index.html`.

## Structure

```
index.html          page structure, bilingual content, language switch
assets/style.css    all styling (light/dark, responsive)
scripts/deploy.sh   parameterized deploy helper
LICENSE             MIT license
```

## Language

Chinese is the default. The `EN` button in the header switches to English and
stores the choice in `localStorage`. To translate a new block, wrap each
language in `<span lang="zh-CN">` / `<span lang="en">` inside a `.i18n` element.

## Adding a work entry

1. Copy an `<article class="work">` block in `index.html`.
2. Fill in: title + link, a `tag` label, a one-line description.
3. If the project exposes public badges, add them under `<p class="badges">` using the provider's badge URL.
4. Mark unfinished projects with `<span class="tag draft">in progress</span>`.

## License

The site content is personal portfolio material. Code in this repository is released under MIT (see LICENSE).
