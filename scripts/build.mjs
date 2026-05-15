import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const cardsPath = path.join(root, "cards.json");
const cards = JSON.parse(await fs.readFile(cardsPath, "utf8"));

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function assertHttps(url, field, slug) {
  if (!/^https:\/\//i.test(String(url || ""))) {
    throw new Error(`${slug}: ${field} must be an absolute HTTPS URL.`);
  }
}

function dimensions(ratio) {
  return ratio === "16:9" ? { width: 640, height: 360 } : { width: 480, height: 854 };
}

function pageUrl(baseUrl, pathname) {
  const cleanBase = String(baseUrl || "").replace(/\/+$/, "");
  return `${cleanBase}${pathname}`;
}

function renderCardPage(card, baseUrl) {
  const { width, height } = dimensions(card.ratio);
  const shareUrl = pageUrl(baseUrl, `/v/${encodeURIComponent(card.slug)}/`);
  const playerUrl = pageUrl(baseUrl, `/player/${encodeURIComponent(card.slug)}/`);
  const streamTags = card.streamUrl ? `
    <meta name="twitter:player:stream" content="${escapeHtml(card.streamUrl)}" />
    <meta name="twitter:player:stream:content_type" content="video/mp4" />` : "";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(card.title)}</title>
    <meta name="description" content="${escapeHtml(card.description)}" />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${escapeHtml(shareUrl)}" />
    <meta name="twitter:card" content="player" />
    <meta name="twitter:site" content="@OFFINDRCOM" />
    <meta name="twitter:title" content="${escapeHtml(card.title)}" />
    <meta name="twitter:description" content="${escapeHtml(card.description)}" />
    <meta name="twitter:image" content="${escapeHtml(card.posterUrl)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(card.title)}" />
    <meta name="twitter:player" content="${escapeHtml(playerUrl)}" />
    <meta name="twitter:player:width" content="${width}" />
    <meta name="twitter:player:height" content="${height}" />${streamTags}
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(shareUrl)}" />
    <meta property="og:title" content="${escapeHtml(card.title)}" />
    <meta property="og:description" content="${escapeHtml(card.description)}" />
    <meta property="og:image" content="${escapeHtml(card.posterUrl)}" />
    <meta property="og:video" content="${escapeHtml(playerUrl)}" />
    <meta property="og:video:secure_url" content="${escapeHtml(playerUrl)}" />
    <meta property="og:video:type" content="text/html" />
    <meta property="og:video:width" content="${width}" />
    <meta property="og:video:height" content="${height}" />
    <style>
      html, body { margin: 0; min-height: 100%; background: #050507; color: #fff; font-family: system-ui, sans-serif; }
      body { display: grid; place-items: center; padding: 24px; }
      a { color: inherit; text-decoration: none; }
      .card { width: min(420px, 100%); border: 1px solid rgba(255,255,255,.16); border-radius: 16px; overflow: hidden; background: #121219; }
      .media { aspect-ratio: ${width} / ${height}; background: #000; }
      .media img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .body { padding: 14px 16px 16px; }
      h1 { margin: 0 0 4px; font-size: 18px; }
      p { margin: 0; color: rgba(255,255,255,.7); }
    </style>
  </head>
  <body>
    <a class="card" href="${escapeHtml(card.landingUrl)}" rel="sponsored nofollow">
      <div class="media"><img src="${escapeHtml(card.posterUrl)}" alt="" /></div>
      <div class="body"><h1>${escapeHtml(card.title)}</h1><p>${escapeHtml(card.description)}</p></div>
    </a>
  </body>
</html>
`;
}

function renderPlayerPage(card) {
  const { width, height } = dimensions(card.ratio);
  const delay = Math.max(0, Number(card.clickDelayMs ?? 2500));
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escapeHtml(card.title)}</title>
    <meta name="robots" content="noindex, nofollow" />
    <style>
      html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; background: #000; }
      .stage { position: fixed; inset: 0; background: #000; }
      iframe { width: 100%; height: 100%; border: 0; display: block; background: #000; }
      .hit { display: none; position: fixed; inset: 0; z-index: 5; cursor: pointer; }
      body.ready .hit { display: block; }
      @media (min-aspect-ratio: ${width}/${height}) {
        .stage { width: calc(100vh * ${width} / ${height}); left: 50%; transform: translateX(-50%); }
      }
    </style>
  </head>
  <body>
    <div class="stage">
      <iframe
        src="${escapeHtml(card.embedUrl)}"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowfullscreen
        referrerpolicy="no-referrer-when-downgrade"
      ></iframe>
    </div>
    <a class="hit" href="${escapeHtml(card.landingUrl)}" target="_top" rel="sponsored nofollow" aria-label="Continue"></a>
    <script>
      setTimeout(function () {
        document.body.classList.add("ready");
      }, ${delay});
    </script>
  </body>
</html>
`;
}

await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });
await fs.writeFile(path.join(dist, ".nojekyll"), "");

const baseUrl = process.env.PAGES_BASE_URL || "https://example.github.io/offindr-x-cards";

for (const card of cards) {
  if (!/^[a-z0-9-]+$/.test(card.slug || "")) throw new Error(`${card.slug}: slug must use a-z, 0-9, and hyphen only.`);
  assertHttps(card.embedUrl, "embedUrl", card.slug);
  assertHttps(card.posterUrl, "posterUrl", card.slug);
  assertHttps(card.landingUrl, "landingUrl", card.slug);
  if (card.streamUrl) assertHttps(card.streamUrl, "streamUrl", card.slug);

  const cardDir = path.join(dist, "v", card.slug);
  const playerDir = path.join(dist, "player", card.slug);
  await fs.mkdir(cardDir, { recursive: true });
  await fs.mkdir(playerDir, { recursive: true });
  await fs.writeFile(path.join(cardDir, "index.html"), renderCardPage(card, baseUrl));
  await fs.writeFile(path.join(playerDir, "index.html"), renderPlayerPage(card));
}

await fs.writeFile(path.join(dist, "index.html"), `<!doctype html>
<html><head><meta charset="utf-8"><meta name="robots" content="noindex"></head>
<body>${cards.map((card) => `<p><a href="/v/${card.slug}/">${escapeHtml(card.title)}</a></p>`).join("")}</body></html>
`);

console.log(`Generated ${cards.length} card(s) in ${dist}`);
