#!/usr/bin/env node
// build-notes.mjs — zero-dependency Markdown -> static HTML for the /notes blog.
// Reads notes/*.md (with front matter), writes notes/<slug>.html + notes/posts.json.
// No npm, no network. Covers the subset used by these posts:
// headings, paragraphs, bold, inline code, fenced code, links, images,
// GFM tables, ordered/unordered lists, blockquote, hr.
//
// Usage:  node scripts/build-notes.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const NOTES = join(ROOT, "notes");
const SITE = "https://wrenxin.com";

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function inline(s) {
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, a, src) => `<img alt="${a}" src="${src}" loading="lazy">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t, href) => {
    const ext = /^https?:/i.test(href);
    return `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
  });
  s = s.replace(/`([^`]+)`/g, (_m, c) => `<code>${c}</code>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, (_m, b) => `<strong>${b}</strong>`);
  return s;
}
function splitRow(line) {
  return line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  let para = [];
  const flushPara = () => {
    if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; }
  };
  while (i < lines.length) {
    const line = lines[i];

    if (/^```/.test(line)) {
      flushPara();
      const lang = line.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++; // skip closing fence
      const cls = lang ? ` class="language-${lang}"` : "";
      out.push(`<pre><code${cls}>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }

    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      flushPara();
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      const thead = `<thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      out.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      flushPara();
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inline(h[2])}</h${lvl}>`);
      i++;
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) { flushPara(); out.push("<hr>"); i++; continue; }

    if (/^>\s?/.test(line)) {
      flushPara();
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`<blockquote>${mdToHtml(buf.join("\n"))}</blockquote>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      flushPara();
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      out.push(`<ul>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      flushPara();
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      out.push(`<ol>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ol>`);
      continue;
    }

    if (line.trim() === "") { flushPara(); i++; continue; }
    para.push(line.trim());
    i++;
  }
  flushPara();
  return out.join("\n");
}

function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { fm: {}, body: raw };
  const fm = {};
  for (const l of m[1].split(/\r?\n/)) {
    const kv = l.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { fm, body: raw.slice(m[0].length) };
}

function page(fm, bodyHtml) {
  const title = fm.title || "札记";
  const desc = fm.summary || title;
  const slug = fm.slug;
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} — Wren Xin</title>
<link rel="canonical" href="${SITE}/notes/${slug}.html">
<meta name="description" content="${esc(desc)}">
<link rel="icon" type="image/svg+xml" href="../assets/favicon.svg">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/notes/${slug}.html">
<link rel="stylesheet" href="../assets/style.css">
</head>
<body>
<main>
  <p class="post-nav"><a href="../index.html"><span lang="zh-CN">← 返回首页</span><span lang="en">← Home</span></a></p>
  <article class="post">
    <h1>${esc(title)}</h1>
    <p class="post-meta">${fm.date ? esc(fm.date) : ""}</p>
${bodyHtml}
  </article>
  <footer><p class="copyright">&copy; Wren-Xin · <a href="https://github.com/Wren-Xin">GitHub</a></p></footer>
</main>
</body>
</html>
`;
}

if (!existsSync(NOTES)) { console.error("no notes/ dir"); process.exit(1); }
const files = readdirSync(NOTES).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
const posts = [];
for (const f of files) {
  const raw = readFileSync(join(NOTES, f), "utf8");
  const { fm, body } = parseFrontMatter(raw);
  const slug = fm.slug || basename(f, ".md");
  fm.slug = slug;
  const html = page(fm, mdToHtml(body));
  writeFileSync(join(NOTES, slug + ".html"), html, "utf8");
  posts.push({ slug, title: fm.title || slug, date: fm.date || "", summary: fm.summary || "" });
  console.log("built", slug + ".html");
}
posts.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
writeFileSync(join(NOTES, "posts.json"), JSON.stringify(posts, null, 2), "utf8");
console.log("wrote posts.json (" + posts.length + " posts)");
