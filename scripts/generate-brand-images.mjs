// Generates HireVerse brand/promo images into public/brand/ (SVG + PNG).
// Run: node scripts/generate-brand-images.mjs
// Edit the copy below and re-run to update every image.
import fs from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const OUT = path.join(process.cwd(), "public", "brand")

const C = {
  bg: "#0b0f12",
  bg2: "#0f1519",
  card: "#141a1f",
  border: "#262e35",
  text: "#f1f5f9",
  muted: "#94a3b8",
  dim: "#64748b",
  green: "#10b981",
  greenSoft: "rgba(16,185,129,0.14)",
  amber: "#f59e0b",
  amberSoft: "rgba(245,158,11,0.16)",
  red: "#ef4444",
  redSoft: "rgba(239,68,68,0.16)",
}
const FONT = "Segoe UI, Inter, Helvetica Neue, Arial, sans-serif"

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

// Lucide "clipboard-check" icon, drawn on a 24×24 grid.
function clipboardIcon(x, y, size, color = "#fff", stroke = 2) {
  const k = size / 24
  return `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">
    <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <path d="m9 14 2 2 4-4"/>
  </g>`
}

function logoMark(x, y, size) {
  const r = size * 0.24
  return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${C.green}"/>
  ${clipboardIcon(x + size * 0.2, y + size * 0.2, size * 0.6, "#ffffff", 2)}`
}

function wordmark(x, y, size, color = C.text) {
  return `${logoMark(x, y, size)}
  <text x="${x + size * 1.3}" y="${y + size * 0.72}" font-family="${FONT}" font-size="${size * 0.62}" font-weight="700" fill="${color}" letter-spacing="-0.5">HireVerse</text>`
}

function textLines(lines, { x, y, size, weight = 700, color = C.text, lh = 1.12, anchor = "start", spacing = -1 }) {
  return lines
    .map((line, i) => {
      const parts = Array.isArray(line) ? line : [[line, color]]
      const spans = parts.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join("")
      return `<text x="${x}" y="${y + i * size * lh}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}">${spans}</text>`
    })
    .join("\n")
}

function pill(x, y, text, { fg, bg, size = 16, padX = 12, h = 30, icon = "dot" }) {
  const w = padX * 2 + 18 * (size / 15) + text.length * size * 0.56
  const k = size / 15
  const iconSvg =
    icon === "check"
      ? `<path d="M${x + padX} ${y + h / 2} l${4 * k} ${4 * k} l${8 * k} ${-8 * k}" fill="none" stroke="${fg}" stroke-width="${2.4 * Math.min(k, 1.6)}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M${x + padX + 6 * k} ${y + h / 2 - 7 * k} l${7 * k} ${13 * k} h${-14 * k} z" fill="none" stroke="${fg}" stroke-width="${2 * Math.min(k, 1.6)}" stroke-linejoin="round"/>`
  return {
    w,
    svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${bg}"/>
    ${iconSvg}
    <text x="${x + padX + 20 * (size / 15)}" y="${y + h / 2 + size * 0.36}" font-family="${FONT}" font-size="${size}" font-weight="600" fill="${fg}">${esc(text)}</text>`,
  }
}

const SAMPLE = [
  { name: "Ananya Iyer", ini: "AI", s: [92, 88, 84], level: "clean", note: "No issues" },
  { name: "Rohan Mehta", ini: "RM", s: [89, 91, 79], level: "clean", note: "No issues" },
  { name: "Priya Nair", ini: "PN", s: [86, 82, 81], level: "review", note: "3 tab switches" },
  { name: "Karan Shah", ini: "KS", s: [84, 95, 52], level: "flagged", note: "2 people on camera" },
]
const LEVEL = {
  clean: { fg: C.green, bg: C.greenSoft, icon: "check" },
  review: { fg: C.amber, bg: C.amberSoft, icon: "warn" },
  flagged: { fg: C.red, bg: C.redSoft, icon: "warn" },
}

// Ranked shortlist card, drawn at a base width of 640 and scaled.
function shortlistCard(x, y, scale = 1, { rows = SAMPLE } = {}) {
  const W = 720
  const rowH = 58
  const H = 150 + rows.length * rowH + 16
  const cols = { name: 24, m: 280, t: 365, i: 450, integ: 545 }
  const bar = (cx, cy, v) => {
    const color = v >= 75 ? C.green : v >= 60 ? C.amber : C.red
    return `<rect x="${cx}" y="${cy - 4}" width="40" height="6" rx="3" fill="${C.border}"/>
      <rect x="${cx}" y="${cy - 4}" width="${(40 * v) / 100}" height="6" rx="3" fill="${color}"/>
      <text x="${cx + 46}" y="${cy + 3}" font-family="${FONT}" font-size="15" font-weight="600" fill="${C.text}">${v}</text>`
  }
  const rowSvg = rows
    .map((r, i) => {
      const ry = 150 + i * rowH
      const cy = ry + rowH / 2
      const lv = LEVEL[r.level]
      const p = pill(cols.integ, cy - 14, r.note, { fg: lv.fg, bg: lv.bg, size: 13, padX: 9, h: 28, icon: lv.icon })
      return `${i === 0 ? `<rect x="10" y="${ry + 4}" width="${W - 20}" height="${rowH - 8}" rx="10" fill="${C.greenSoft}" opacity="0.5"/>` : ""}
      <text x="${cols.name}" y="${cy + 5}" font-family="${FONT}" font-size="14" fill="${C.dim}">${i + 1}</text>
      <circle cx="${cols.name + 34}" cy="${cy}" r="15" fill="${C.border}"/>
      <text x="${cols.name + 34}" y="${cy + 4.5}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${C.text}">${r.ini}</text>
      <text x="${cols.name + 58}" y="${cy + 5}" font-family="${FONT}" font-size="16" font-weight="600" fill="${C.text}">${esc(r.name)}</text>
      ${bar(cols.m, cy, r.s[0])}${bar(cols.t, cy, r.s[1])}${bar(cols.i, cy, r.s[2])}
      ${p.svg}`
    })
    .join("\n")
  const stats = [
    ["412", "SCREENED"],
    ["64", "TESTED"],
    ["21", "INTERVIEWED"],
    ["12", "SHORTLIST"],
  ]
    .map(([v, l], i) => {
      const sx = (W / 4) * i
      return `${i ? `<line x1="${sx}" y1="72" x2="${sx}" y2="118" stroke="${C.border}"/>` : ""}
      <text x="${sx + W / 8}" y="96" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="${C.text}">${v}</text>
      <text x="${sx + W / 8}" y="112" text-anchor="middle" font-family="${FONT}" font-size="10" letter-spacing="1" fill="${C.dim}">${l}</text>`
    })
    .join("\n")
  const verified = pill(W - 190, 22, "Verified shortlist", { fg: C.green, bg: C.greenSoft, size: 14, padX: 10, h: 30, icon: "check" })
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <rect x="0" y="0" width="${W}" height="${H}" rx="22" fill="${C.card}" stroke="${C.border}"/>
    <text x="24" y="40" font-family="${FONT}" font-size="18" font-weight="700" fill="${C.text}">Senior React Developer</text>
    <text x="24" y="62" font-family="${FONT}" font-size="14" fill="${C.muted}">412 applicants → 12 shortlisted</text>
    ${verified.svg}
    <line x1="0" y1="72" x2="${W}" y2="72" stroke="${C.border}"/>
    ${stats}
    <line x1="0" y1="118" x2="${W}" y2="118" stroke="${C.border}"/>
    ${["CANDIDATE", "MATCH", "TEST", "AI INTERVIEW", "INTEGRITY"]
      .map((h, i) => `<text x="${[cols.name, cols.m, cols.t, cols.i, cols.integ][i]}" y="140" font-family="${FONT}" font-size="10.5" letter-spacing="1" font-weight="600" fill="${C.dim}">${h}</text>`)
      .join("")}
    ${rowSvg}
  </g>`
}

function integrityCard(x, y, scale = 1) {
  const W = 560
  const events = [
    ["TEST", "Copy attempt blocked", "review"],
    ["TEST", "Switched to another tab 3 times", "review"],
    ["INTERVIEW", "Second person detected on camera", "flagged"],
    ["INTERVIEW", "Looking away from the screen", "review"],
  ]
  const rows = events
    .map(([when, text, lvl], i) => {
      const ry = 128 + i * 68
      const lv = LEVEL[lvl]
      return `<rect x="24" y="${ry}" width="${W - 48}" height="56" rx="12" fill="${C.bg2}" stroke="${C.border}"/>
      <text x="44" y="${ry + 33}" font-family="${FONT}" font-size="12" letter-spacing="1" font-weight="600" fill="${C.dim}">${when}</text>
      <rect x="138" y="${ry + 12}" width="32" height="32" rx="8" fill="${lv.bg}"/>
      <path d="M${154} ${ry + 19} l8 15 h-16 z" fill="none" stroke="${lv.fg}" stroke-width="2" stroke-linejoin="round"/>
      <text x="186" y="${ry + 34}" font-family="${FONT}" font-size="18" fill="${C.text}">${esc(text)}</text>`
    })
    .join("\n")
  const badge = pill(W - 178, 24, "Needs review", { fg: C.red, bg: C.redSoft, size: 15, padX: 10, h: 32, icon: "warn" })
  const H = 128 + events.length * 68 + 60
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <rect width="${W}" height="${H}" rx="24" fill="${C.card}" stroke="${C.border}"/>
    <text x="28" y="50" font-family="${FONT}" font-size="13" letter-spacing="1.2" font-weight="600" fill="${C.dim}">INTEGRITY REPORT</text>
    <text x="28" y="96" font-family="${FONT}" font-size="22" font-weight="700" fill="${C.text}">Karan Shah · Senior React Developer</text>
    ${badge.svg}
    ${rows}
    <text x="28" y="${H - 26}" font-family="${FONT}" font-size="15" fill="${C.muted}">You see what happened and when. The decision stays with your team.</text>
  </g>`
}

function background(w, h, { glowX = 0.75, glowY = 0.1, grid = true } = {}) {
  return `<defs>
    <radialGradient id="glow" cx="${glowX}" cy="${glowY}" r="0.75">
      <stop offset="0" stop-color="${C.green}" stop-opacity="0.28"/>
      <stop offset="0.55" stop-color="${C.green}" stop-opacity="0.04"/>
      <stop offset="1" stop-color="${C.green}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="#ffffff" stroke-opacity="0.045"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="${C.bg}"/>
  ${grid ? `<rect width="${w}" height="${h}" fill="url(#grid)"/>` : ""}
  <rect width="${w}" height="${h}" fill="url(#glow)"/>`
}

const svgDoc = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`

const images = {
  // Website link previews (WhatsApp, LinkedIn, X, Slack) + video intro card
  "og-image": [1200, 630, (w, h) => `${background(w, h)}
    ${wordmark(64, 60, 52)}
    ${textLines(["From 500 applicants", "to a shortlist", [["you can trust.", C.green]]], { x: 64, y: 230, size: 50 })}
    ${textLines(["Resume matching, proctored tests and AI voice", "interviews, with an integrity report on everyone."], { x: 64, y: 420, size: 22, weight: 400, color: C.muted, lh: 1.45, spacing: 0 })}
    ${pill(64, 520, "Free during early access", { fg: C.green, bg: C.greenSoft, size: 17, h: 36, icon: "check" }).svg}
    ${shortlistCard(604, 160, 0.74)}`],

  // LinkedIn / Instagram feed post
  "social-square": [1080, 1080, (w, h) => `${background(w, h, { glowX: 0.5, glowY: 0.05 })}
    ${wordmark(72, 72, 56)}
    ${textLines(["500 applicants in.", [["A verified shortlist out.", C.green]]], { x: 72, y: 250, size: 66 })}
    ${textLines(["HireVerse screens every candidate for you, then shows", "you who's real, who's skilled, and who to meet."], { x: 72, y: 392, size: 26, weight: 400, color: C.muted, lh: 1.45, spacing: 0 })}
    ${shortlistCard(72, 488, 1.28)}
    ${textLines(["hireverse · AI-verified shortlists for recruiters"], { x: 72, y: 1046, size: 22, weight: 500, color: C.dim, spacing: 0 })}`],

  // Instagram / WhatsApp story, 9:16
  "story-integrity": [1080, 1920, (w, h) => `${background(w, h, { glowX: 0.3, glowY: 0.0 })}
    ${wordmark(80, 110, 64)}
    ${textLines(["A score is only", "useful if you know", [["it was earned.", C.green]]], { x: 80, y: 380, size: 86 })}
    ${textLines(["Every HireVerse test and AI interview comes", "with an integrity report: tab switches, a second", "person on camera, someone looking away."], { x: 80, y: 700, size: 32, weight: 400, color: C.muted, lh: 1.5, spacing: 0 })}
    ${integrityCard(80, 900, 1.65)}
    ${pill(80, 1740, "Free during early access", { fg: C.green, bg: C.greenSoft, size: 30, padX: 22, h: 64, icon: "check" }).svg}`],

  // YouTube thumbnail for the demo video
  "youtube-thumbnail": [1280, 720, (w, h) => `${background(w, h, { glowX: 0.2, glowY: 0.2 })}
    ${wordmark(64, 56, 56)}
    ${textLines([[["500 ", C.text], ["→ ", C.dim], ["12", C.green]]], { x: 64, y: 330, size: 170, spacing: -4 })}
    ${textLines(["applicants to a", "verified shortlist"], { x: 64, y: 430, size: 58 })}
    <g transform="translate(64 560)">
      <rect width="300" height="84" rx="42" fill="${C.green}"/>
      <path d="M44 22 L72 42 L44 62 Z" fill="#06261b"/>
      <text x="92" y="54" font-family="${FONT}" font-size="30" font-weight="700" fill="#06261b">Watch demo</text>
    </g>
    ${shortlistCard(690, 160, 0.78)}`],

  // LinkedIn company page cover (1584×396)
  "linkedin-banner": [1584, 396, (w, h) => `${background(w, h, { glowX: 0.85, glowY: 0.5, grid: true })}
    ${textLines(["AI-verified shortlists", [["for recruiters.", C.green]]], { x: 560, y: 170, size: 58 })}
    ${textLines(["Resume matching · Proctored tests · AI voice interviews · Integrity reports"], { x: 560, y: 290, size: 24, weight: 400, color: C.muted, spacing: 0 })}`],

  // Square logo (profile pictures, favicon source)
  "logo-mark": [512, 512, (w, h) => `<rect width="${w}" height="${h}" fill="none"/>${logoMark(0, 0, 512)}`],

  // Horizontal logo on dark
  "logo-wordmark-dark": [880, 320, (w, h) => `<rect width="${w}" height="${h}" fill="${C.bg}"/>${wordmark(80, 80, 160)}`],

  // AI video outro: START frame (empty branded scene, no text, so the model has nothing to garble)
  "video-outro-start": [1280, 720, (w, h) => `${background(w, h, { glowX: 0.5, glowY: 0.5, grid: true })}`],

  // AI video outro: END frame (exact logo + tagline the clip must land on)
  "video-outro-end": [1280, 720, (w, h) => `${background(w, h, { glowX: 0.5, glowY: 0.45, grid: false })}
    ${wordmark(w / 2 - 300, h / 2 - 120, 140)}
    ${textLines(["AI-verified shortlists for recruiters."], { x: w / 2, y: h / 2 + 110, size: 34, weight: 500, color: C.muted, anchor: "middle", spacing: 0 })}`],
}

await fs.mkdir(OUT, { recursive: true })
for (const [name, [w, h, draw]] of Object.entries(images)) {
  const svg = svgDoc(w, h, draw(w, h))
  await fs.writeFile(path.join(OUT, `${name}.svg`), svg)
  await sharp(Buffer.from(svg), { density: 144 }).resize(w, h).png({ compressionLevel: 9 }).toFile(path.join(OUT, `${name}.png`))
  console.log(`✓ public/brand/${name}.png (${w}×${h})`)
}
