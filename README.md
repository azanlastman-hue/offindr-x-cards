# OFFindr X Player Pages

Static GitHub Pages test project for X Player Cards.

## How it works

- `cards.json` is the source list.
- `npm run build` generates static HTML into `dist/`.
- Share URLs look like `/v/<slug>/`.
- Player iframe URLs look like `/player/<slug>/`.
- The player page embeds the third-party video URL, then enables a full-frame click layer after `clickDelayMs` to send users to `landingUrl`.

## Setup

1. Create a new GitHub repository, for example `offindr-x-cards`.
2. Copy this folder into that repo.
3. Edit `cards.json`.
4. Build with your final Pages URL:

```powershell
$env:PAGES_BASE_URL="https://YOUR_USERNAME.github.io/offindr-x-cards"
npm run build
```

5. Publish `dist/` with GitHub Pages.

## Card fields

- `slug`: URL slug, only lowercase letters, numbers, and hyphens.
- `title`: X card title.
- `description`: X card description.
- `embedUrl`: third-party iframe embed URL.
- `streamUrl`: optional direct MP4 URL. Leave empty if the third-party embed has no direct MP4.
- `posterUrl`: required fallback image for X Player Card.
- `landingUrl`: where the user is sent after clicking the player.
- `ratio`: `9:16` or `16:9`.
- `clickDelayMs`: delay before clicks on the player frame redirect to `landingUrl`.

## Important

Use a brand-new slug for every X test. X caches cards aggressively.
