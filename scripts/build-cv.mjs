import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cvData } from "./cv-data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const photoPath = path.join(publicDir, "dami.jpg");

function findBrowser() {
  const candidates =
    process.platform === "win32"
      ? [
          path.join(process.env.ProgramFiles || "C:\\Program Files", "Google\\Chrome\\Application\\chrome.exe"),
          path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Google\\Chrome\\Application\\chrome.exe"),
          path.join(process.env.LocalAppData || "", "Google\\Chrome\\Application\\chrome.exe"),
          path.join(process.env.ProgramFiles || "C:\\Program Files", "Microsoft\\Edge\\Application\\msedge.exe"),
          path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Microsoft\\Edge\\Application\\msedge.exe"),
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/microsoft-edge",
          ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("Could not find Chrome or Edge to render PDFs. Install Google Chrome or Microsoft Edge.");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getPhotoDataUri() {
  const buf = fs.readFileSync(photoPath);
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

const icons = {
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>`,
  github: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  arrowUpRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>`,
};

function renderHtml(data, photoUri) {
  const experienceHtml = data.experience
    .map(
      (item) => `
      <div class="entry">
        <div class="entry-header">
          <div class="entry-title">${escapeHtml(item.title)}</div>
          <span class="entry-period">${escapeHtml(item.period)}</span>
        </div>
        <div class="entry-sub">
          <span class="entry-org">${escapeHtml(item.organization)}</span>
          <span class="entry-sep">·</span>
          <span class="entry-loc">${escapeHtml(item.location)}</span>
        </div>
        <ul class="bullet-list">
          ${item.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
        </ul>
      </div>`
    )
    .join("");

  const projectsHtml = data.projects
    .map(
      (proj) => `
      <div class="project-entry">
        <div class="project-header">
          <div class="project-title-group">
            <span class="entry-title">${escapeHtml(proj.name)}</span>
            ${
              proj.url
                ? `<a class="project-link" href="${escapeHtml(proj.url)}">${escapeHtml(proj.urlLabel)}${icons.arrowUpRight}</a>`
                : ""
            }
          </div>
          <span class="project-tech">${escapeHtml(proj.tech)}</span>
        </div>
        <p class="project-desc">${escapeHtml(proj.description)}</p>
      </div>`
    )
    .join("");

  const educationHtml = data.education
    .map(
      (edu) => `
      <div class="edu-entry">
        <div class="edu-top">
          <span class="edu-degree">${escapeHtml(edu.degree)}</span>
          <span class="edu-period">${escapeHtml(edu.period)}</span>
        </div>
        <div class="edu-school">${escapeHtml(edu.school)}</div>
        ${edu.details ? `<p class="edu-details">${escapeHtml(edu.details)}</p>` : ""}
      </div>`
    )
    .join("");

  const skillsHtml = data.skills
    .map(
      (group) => `
      <div class="skill-group">
        <div class="skill-category">${escapeHtml(group.category)}</div>
        <div class="skill-pills">
          ${group.items.map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")}
        </div>
      </div>`
    )
    .join("");

  const languagesHtml = data.languages
    .map(
      (l) => `
      <div class="lang-row">
        <span class="lang-name">${escapeHtml(l.name)}</span>
        <span class="lang-level">${escapeHtml(l.level)}</span>
      </div>`
    )
    .join("");

  const interestsHtml = data.interests
    .map((i) => `<span class="interest-tag">${escapeHtml(i)}</span>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="${escapeHtml(data.lang)}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(data.name)} — CV</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4;
      margin: 0;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 210mm;
      height: 297mm;
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #1e293b;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      overflow: hidden;
    }

    .page {
      width: 210mm;
      height: 297mm;
      display: flex;
      flex-direction: column;
      background: #ffffff;
    }

    /* Header */
    .header {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #172554 100%);
      color: #ffffff;
      padding: 22px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      border-bottom: 3.5px solid #2563eb;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .avatar {
      width: 78px;
      height: 78px;
      border-radius: 50%;
      object-fit: cover;
      object-position: center 20%;
      border: 2.5px solid rgba(255, 255, 255, 0.88);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
      flex-shrink: 0;
    }

    .name {
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.12;
      color: #ffffff;
    }

    .role {
      font-size: 11px;
      font-weight: 500;
      color: #93c5fd;
      margin-top: 5px;
      letter-spacing: 0.01em;
    }

    .location-line {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-top: 7px;
      font-size: 10px;
      color: #cbd5e1;
    }

    .location-line svg {
      width: 11.5px;
      height: 11.5px;
      color: #60a5fa;
      flex-shrink: 0;
    }

    .header-contact {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: flex-end;
      flex-shrink: 0;
    }

    .contact-item {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 9.8px;
      color: #e2e8f0;
      text-decoration: none;
    }

    .contact-item svg {
      width: 12px;
      height: 12px;
      color: #60a5fa;
      flex-shrink: 0;
    }

    /* Main two-column grid */
    .body {
      flex: 1;
      display: grid;
      grid-template-columns: 1.85fr 1fr;
      min-height: 0;
    }

    .main-col {
      padding: 22px 24px 22px 28px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .side-col {
      background: #f8fafc;
      border-left: 1px solid #e2e8f0;
      padding: 22px 24px 22px 20px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    /* Section headings */
    .section-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #1d4ed8;
      padding-bottom: 5px;
      border-bottom: 1.5px solid #dbeafe;
      margin-bottom: 10px;
    }

    /* Profile */
    .profile-text {
      font-size: 10.2px;
      line-height: 1.55;
      color: #334155;
    }

    /* Experience */
    .entry {
      margin-bottom: 12px;
    }

    .entry:last-child {
      margin-bottom: 0;
    }

    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }

    .entry-title {
      font-size: 10.8px;
      font-weight: 700;
      color: #0f172a;
    }

    .entry-sub {
      margin-top: 1px;
      margin-bottom: 4.5px;
      font-size: 9.6px;
    }

    .entry-sep {
      color: #94a3b8;
      margin: 0 4px;
    }

    .entry-org {
      font-weight: 600;
      color: #1d4ed8;
    }

    .entry-loc {
      color: #64748b;
    }

    .entry-period {
      font-size: 9px;
      font-weight: 600;
      color: #64748b;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .bullet-list {
      list-style: none;
      padding-left: 0;
      display: flex;
      flex-direction: column;
      gap: 3.5px;
    }

    .bullet-list li {
      position: relative;
      padding-left: 12px;
      font-size: 9.7px;
      line-height: 1.46;
      color: #334155;
    }

    .bullet-list li::before {
      content: "";
      position: absolute;
      left: 1px;
      top: 5.8px;
      width: 4.2px;
      height: 4.2px;
      border-radius: 50%;
      background: #2563eb;
    }

    /* Projects */
    .project-entry {
      margin-bottom: 11px;
      padding-left: 10px;
      border-left: 2.5px solid #bfdbfe;
    }

    .project-entry:last-child {
      margin-bottom: 0;
    }

    .project-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 2.5px;
    }

    .project-title-group {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
    }

    .project-link {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 8.8px;
      font-weight: 600;
      color: #2563eb;
      text-decoration: none;
    }

    .project-link svg {
      width: 9.5px;
      height: 9.5px;
    }

    .project-tech {
      font-size: 8.6px;
      font-weight: 600;
      color: #64748b;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .project-desc {
      font-size: 9.6px;
      line-height: 1.46;
      color: #334155;
    }

    /* Sidebar: Education */
    .edu-entry {
      margin-bottom: 11px;
    }

    .edu-entry:last-child {
      margin-bottom: 0;
    }

    .edu-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 6px;
    }

    .edu-degree {
      font-size: 10px;
      font-weight: 700;
      color: #0f172a;
    }

    .edu-period {
      font-size: 8.5px;
      font-weight: 600;
      color: #64748b;
      white-space: nowrap;
    }

    .edu-school {
      font-size: 9.2px;
      font-weight: 600;
      color: #1d4ed8;
      margin-top: 1.5px;
    }

    .edu-details {
      font-size: 8.9px;
      line-height: 1.42;
      color: #475569;
      margin-top: 2.5px;
    }

    .next-goal {
      margin-top: 10px;
      padding: 8px 10px;
      background: #eff6ff;
      border: 1px dashed #93c5fd;
      border-radius: 6px;
    }

    .next-goal-label {
      font-size: 7.8px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #1d4ed8;
    }

    .next-goal-title {
      font-size: 9.6px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 2px;
    }

    .next-goal-sub {
      font-size: 8.6px;
      color: #475569;
      margin-top: 1px;
    }

    /* Sidebar: Skills */
    .skill-group {
      margin-bottom: 9.5px;
    }

    .skill-group:last-child {
      margin-bottom: 0;
    }

    .skill-category {
      font-size: 8.9px;
      font-weight: 700;
      color: #334155;
      margin-bottom: 4px;
    }

    .skill-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .pill {
      font-size: 8.4px;
      font-weight: 500;
      color: #1e293b;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 2px 6.5px;
    }

    /* Sidebar: Languages */
    .lang-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9.6px;
      padding: 4px 0;
      border-bottom: 1px solid #e2e8f0;
    }

    .lang-row:last-child {
      border-bottom: none;
    }

    .lang-name {
      font-weight: 600;
      color: #0f172a;
    }

    .lang-level {
      font-size: 8.9px;
      color: #1d4ed8;
      font-weight: 600;
    }

    /* Sidebar: Interests */
    .interests-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .interest-tag {
      font-size: 8.4px;
      color: #475569;
      background: #e2e8f0;
      border-radius: 999px;
      padding: 2.5px 8px;
      font-weight: 500;
    }
  </style>
</head>
<body>
  <div class="page">
    <header class="header">
      <div class="header-left">
        <img class="avatar" src="${photoUri}" alt="${escapeHtml(data.name)}" />
        <div>
          <h1 class="name">${escapeHtml(data.name)}</h1>
          <div class="role">${escapeHtml(data.role)}</div>
          <div class="location-line">
            ${icons.pin}
            <span>${escapeHtml(data.location)}</span>
          </div>
        </div>
      </div>
      <div class="header-contact">
        <a class="contact-item" href="mailto:${escapeHtml(data.email)}">
          <span>${escapeHtml(data.email)}</span>
          ${icons.mail}
        </a>
        <a class="contact-item" href="${escapeHtml(data.website.url)}">
          <span>${escapeHtml(data.website.label)}</span>
          ${icons.globe}
        </a>
        <a class="contact-item" href="${escapeHtml(data.linkedin.url)}">
          <span>${escapeHtml(data.linkedin.label)}</span>
          ${icons.linkedin}
        </a>
        <a class="contact-item" href="${escapeHtml(data.github.url)}">
          <span>${escapeHtml(data.github.label)}</span>
          ${icons.github}
        </a>
      </div>
    </header>

    <div class="body">
      <main class="main-col">
        <section>
          <h2 class="section-title">${escapeHtml(data.labels.profile)}</h2>
          <p class="profile-text">${escapeHtml(data.profile)}</p>
        </section>

        <section>
          <h2 class="section-title">${escapeHtml(data.labels.experience)}</h2>
          ${experienceHtml}
        </section>

        <section>
          <h2 class="section-title">${escapeHtml(data.labels.projects)}</h2>
          ${projectsHtml}
        </section>
      </main>

      <aside class="side-col">
        <section>
          <h2 class="section-title">${escapeHtml(data.labels.education)}</h2>
          ${educationHtml}
          <div class="next-goal">
            <div class="next-goal-label">${escapeHtml(data.labels.nextGoal)}</div>
            <div class="next-goal-title">${escapeHtml(data.nextGoal.degree)}</div>
            <div class="next-goal-sub">${escapeHtml(data.nextGoal.school)} · ${escapeHtml(data.nextGoal.note)}</div>
          </div>
        </section>

        <section>
          <h2 class="section-title">${escapeHtml(data.labels.skills)}</h2>
          ${skillsHtml}
        </section>

        <section>
          <h2 class="section-title">${escapeHtml(data.labels.languages)}</h2>
          ${languagesHtml}
        </section>

        <section>
          <h2 class="section-title">${escapeHtml(data.labels.interests)}</h2>
          <div class="interests-wrap">
            ${interestsHtml}
          </div>
        </section>
      </aside>
    </div>
  </div>
</body>
</html>`;
}

function buildAll() {
  const browser = findBrowser();
  const photoUri = getPhotoDataUri();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cv-build-"));

  try {
    for (const key of Object.keys(cvData)) {
      const data = cvData[key];
      const html = renderHtml(data, photoUri);
      const htmlPath = path.join(tmpDir, `cv-${key}.html`);
      const pdfPath = path.join(publicDir, data.outputFilename);

      fs.writeFileSync(htmlPath, html, "utf8");

      execFileSync(
        browser,
        [
          "--headless=new",
          "--disable-gpu",
          "--no-sandbox",
          "--no-pdf-header-footer",
          `--print-to-pdf=${pdfPath}`,
          pathToFileURL(htmlPath).href,
        ],
        { stdio: "pipe" }
      );

      console.log(`Generated: ${path.relative(rootDir, pdfPath)}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

buildAll();
