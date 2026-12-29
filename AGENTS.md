# AGENTS.md

Instructions for AI coding agents working in `software-architecture-tools`.

For human contributor guidelines (criteria, style, PR flow), see [CONTRIBUTING.md](./CONTRIBUTING.md).

## Repository Overview

This repository is a curated list of free/freemium, browser-based software architecture tools **and** a zero-build static webpage deployed on GitHub Pages.

| File | Role |
|---|---|
| `README.md` | **Single source of truth** for all categories, subtitles, and tool entries |
| `index.html` | Semantic page shell, pre-paint theme script, and GitHub Pages UI |
| `styles.css` | Light/dark theme tokens (`data-theme` + `prefers-color-scheme`), responsive layout |
| `app.js` | Live browser parser for `./README.md`, search, category filters, Cards/Table views, theme toggle |
| `.nojekyll` | Keeps GitHub Pages serving `README.md` and static files verbatim (skips Jekyll) |
| `CONTRIBUTING.md` | Inclusion criteria and contribution style guide |

## Critical Rules

- **Never hardcode tools or categories** in `index.html` or `app.js`. All data must live in `README.md`.
- **Keep `README.md` parser-compatible** so `app.js` renders every entry automatically:
  - Category headings use `## Category Name` (and should be linked in `## Table of Contents`).
  - Optional category subtitle immediately before the table uses `*(Subtitle text)*`.
  - Tool rows use the 3-column Markdown table: `| Name | Description | URL |`.
  - URLs must start with `https://` or `http://` (plain URL or `[text](https://...)` are both supported).
  - Keep rows sorted alphabetically within each category.
  - Keep descriptions concise (under two sentences) and factual — no marketing fluff.
- **No build step or bundler.** Keep the site plain HTML, CSS, and vanilla JS so it runs directly from GitHub Pages.
- **Theme parity:** Any UI change must work in both dark (`#0B1120` default fallback) and light themes using the CSS custom properties in `styles.css`. Do not remove the pre-paint theme script in `index.html` or change the `sat-theme` `localStorage` key unnecessarily.
- **Do not commit local IDE files** (such as `.idea/`).

## Local Verification

`app.js` fetches `./README.md`, which browsers block over `file://`. Always verify changes over HTTP:

```bash
python3 -m http.server 4173
```

Before opening or updating a PR:
1. Confirm `README.md` changes render in the right category with working links and accurate counts.
2. Check the browser console for errors or warnings (especially after editing `app.js`).
3. If UI/CSS changed, verify both dark and light themes and mobile responsiveness.
4. Confirm `git status` only includes intended files.

## Pull Requests

- Prefer small, focused PRs (e.g., one tool or category update per PR when possible).
- When adding a tool, confirm it meets the criteria in `CONTRIBUTING.md`: web-based, usable free tier, and relevant to software architecture or design.
- Keep PR descriptions brief: what changed, why it belongs, and how it was verified.

## Deployment

GitHub Pages deploys automatically from the `master` branch root (`/`) with `.nojekyll` enabled:

- Live site: https://juniormichieletto.github.io/software-architecture-tools/
