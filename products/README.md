# /products/ — the Walli product pages

Static pages for the Walli family: Walli Agent (Mac), Walli Voice (Windows) and a card that links to Walli Calendar.
Plain HTML, one stylesheet, one small script. There is no build step, no framework and no third-party request.
Edit the files and push; GitHub Pages serves them as they are.

```
products/
  index.html                  the family page
  downloads.json              the download manifest (see below)
  walli-agent/                overview, help/, privacy/
  walli-voice/                overview, help/, privacy/
  terms/                      terms of use for Agent and Voice
  assets/
    products.css              the one stylesheet
    products.js               downloads, contact links, small comforts
    brand/                    the approved Walli wordmark artwork
    fonts/                    Source Serif 4 and Geist, with their OFL texts
    img/walli-agent/          app screenshots, light and dark, 2x WebP
    og/walli.png              the share image (the wordmark on white)
```

## Publishing a download

Every download button on the site is drawn from `downloads.json`. A page never shows a button for a file that
is not in the manifest. While an entry is `null`, the page shows the "Coming soon" state. That state is
also what a visitor sees with JavaScript turned off, because it is written into the HTML.

The empty manifest:

```json
{
  "schema": 1,
  "walli-agent": { "mac": null },
  "walli-voice": { "windows": null, "mac": null }
}
```

To publish a build:

A small installer can also be served from this site: put the file in `products/downloads/` and use
`https://burkettinv.com/products/downloads/<file>` as the `url`. Walli Voice for Windows is published this way.
GitHub Pages refuses files over 100 MB, so a large download needs a release or another host.

1. Create a GitHub release on `treyburkett/burkettinv.com` with the tag `walli-agent-v1.0.0` or
   `walli-voice-v0.1.0` and upload the installer. Asset names: `Walli-Agent-1.0.0-arm64.dmg`,
   `Walli-Voice-0.1.0-x64-setup.exe`.
2. Get the SHA-256 and the size in bytes of the exact file you uploaded:
   `shasum -a 256 <file>` and `stat -f%z <file>` on a Mac, or
   `Get-FileHash <file> -Algorithm SHA256` and `(Get-Item <file>).Length` in PowerShell.
3. Replace the `null` with an entry and commit:

```json
{
  "schema": 1,
  "walli-agent": {
    "mac": {
      "version": "1.0.0",
      "url": "https://github.com/treyburkett/burkettinv.com/releases/download/walli-agent-v1.0.0/Walli-Agent-1.0.0-arm64.dmg",
      "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
      "size_bytes": 2400000000,
      "min_os": "macOS 14.2",
      "arch": "Apple Silicon",
      "released": "2026-12-02",
      "signed": true
    }
  },
  "walli-voice": { "windows": null, "mac": null }
}
```

| Field | Meaning |
| --- | --- |
| `version` | Shown in the card title. Required. |
| `url` | Must start with `https://`. Required. Anything else keeps the waiting state. |
| `sha256` | 64 hex characters. Shown with a Copy button. Left out of the card if it is not a valid hash. |
| `size_bytes` | The file size as a number. Shown as MB or GB. |
| `min_os` | For example `macOS 14.2` or `Windows 10`. Shown as "… or later". |
| `arch` | For example `Apple Silicon` or `64-bit (x64)`. |
| `released` | `YYYY-MM-DD`. Shown as a long date. |
| `signed` | `true` shows a "Code-signed" tag. Anything else shows "Not code-signed" and a warning. On Windows the warning explains SmartScreen. |

Only set `"signed": true` for a build that really is code-signed (and, on the Mac, notarized).
`walli-voice.mac` is optional: when it is filled in, the Voice download area adds a second line for the Mac build.

To take a download down, set its entry back to `null`.

Before you publish, also check that the version numbers written in the pages still match: the hero and
download cards, the requirements, the "For version …" line on each help page and the "Applies to …" line on
each privacy page.

## The contact address

Each page has the support address in exactly one element: the footer link marked `data-contact`. Links in the
body that are marked `data-contact-ref` are pointed at it by `products.js`, and without JavaScript they jump to
the footer. To change the address, find and replace it across `products/**/index.html`. It appears twice in
each of the eight pages (the `mailto:` and the visible text) and nowhere else.

## Design

Two layers, both in `assets/products.css`; the comment at the top of that file is the reference.

- **The family frame**, on every page: the Walli wordmark, header, footer, white canvas, Helvetica editorial
  type. Ink `#252421`, Paper `#FAF8F3`, Coral `#FF5C54`, White. Coral is a small accent, never a button colour
  and never small text (`--accent-ink` is the readable variant).
- **A product's own expression**, inside `<main>` only. Walli Agent pages have `<body class="agent">`: Source
  Serif 4 display headings, bronze eyebrows, linen surfaces, and no coral anywhere on the page. Walli Voice
  uses the family frame as is; its interface illustration is set in Geist.

Rules that are easy to break by accident:

- The wordmark is the approved artwork in `assets/brand/`. Do not edit, recolour or retype it, and do not put
  a product name against it. Ink on light, white on dark.
- One radius scale: 6, 9, 12, 16 and pill. No other values, no square boxes.
- Walli Agent images are the app's own fixture previews (sample data). The Walli Voice interface on the page
  is drawn in HTML and CSS and is captioned as an illustration. Do not present a drawing as a screenshot.
- Light and dark follow the visitor's system setting. Motion stops under `prefers-reduced-motion`.
- No third-party scripts, fonts, analytics or embeds. The privacy pages say so.

## Where the words came from

The pages describe what the apps do, checked against their source: `walli-agent` (README, AGENTS,
`docs/user-guide`, `docs/PRIVACY_POLICY_DRAFT.md`, and the code) and the Walli Voice repository. When an app
changes what it stores or sends, update its privacy page and help page in the same change, and the effective
date with them.
