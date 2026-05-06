const profile = {
  name: "Avery Chen",
  title: "Product-minded frontend engineer",
  location: "Shanghai, CN",
  email: "avery@boot.me",
  github: "github.com/avery-boot",
  website: "boot.me",
  resumeName: "Avery-Chen-Resume.pdf",
};

const commandList = [
  "help",
  "about",
  "projects",
  "project",
  "skills",
  "contact",
  "theme",
  "resume",
  "clear",
  "status",
  "matrix",
  "hack",
  "secret",
];

const themes = ["verdant", "neon", "paper"];

const projects = [
  {
    id: "atlas",
    name: "Signal Atlas",
    summary: "A dashboard that turns noisy product telemetry into a calm map of what matters.",
    detail:
      "Built for teams that need to explain product movement without drowning in charts. It uses a layered narrative layout, searchable modules, and live status views.",
    stack: ["Next.js", "MDX", "Framer Motion"],
    link: "https://example.com/signal-atlas",
  },
  {
    id: "luma",
    name: "Luma Notes",
    summary: "A fast capture space for ideas, links, and research with a visual system that stays out of the way.",
    detail:
      "The core experience is built around quick entry, keyboard navigation, and markdown-first organization. It favors speed over ceremony.",
    stack: ["React", "Local-first storage", "Tailwind"],
    link: "https://example.com/luma-notes",
  },
  {
    id: "orbit",
    name: "Orbit Commerce",
    summary: "A storytelling-first storefront focused on conversion and premium motion.",
    detail:
      "Designed for a launch that needed to feel expensive without becoming heavy. The system mixes modular cards, short-form copy, and smooth transitions.",
    stack: ["Vue", "Design tokens", "GSAP"],
    link: "https://example.com/orbit-commerce",
  },
  {
    id: "pulse",
    name: "Pulse Resume",
    summary: "A printable resume builder that renders clean PDF exports from structured content.",
    detail:
      "This project keeps the data in JSON, lets users change templates quickly, and generates a polished resume with a single command.",
    stack: ["TypeScript", "Canvas", "PDF export"],
    link: "https://example.com/pulse-resume",
  },
];

const skills = {
  Frontend: ["React", "Vue", "TypeScript", "Animation systems", "Design systems"],
  Product: ["Content modeling", "Discovery flows", "Storytelling", "Conversion UX"],
  Craft: ["Accessibility", "Performance", "Responsive layouts", "Docs that sell"] ,
};

const state = {
  history: [],
  historyIndex: -1,
  currentThemeIndex: 0,
  activeCommand: "help",
  tabState: {
    query: "",
    matches: [],
    index: 0,
    timestamp: 0,
  },
};

const output = document.getElementById("output");
const form = document.getElementById("terminal-form");
const input = document.getElementById("command-input");
const promptNode = document.getElementById("prompt");
const clockNode = document.getElementById("terminal-clock");
const shareButton = document.getElementById("share-button");
const themeButton = document.getElementById("theme-button");
const statusTheme = document.getElementById("status-theme");
const quickCommandList = document.getElementById("quick-command-list");

const promptText = `${profile.name.toLowerCase().replace(/\s+/g, "-")}@${profile.website}:~$`;
promptNode.textContent = promptText;

autoUpdateClock();
setInterval(autoUpdateClock, 1000);
renderQuickCommands();
bindShareAndTheme();
boot();

function boot() {
  const requested = getRequestedCommand();
  const bootSequence = [
    `Welcome back, ${profile.name}.`,
    `Session initialized at ${formatTimestamp(new Date())}.`,
    "Type help to list commands, or projects to start exploring.",
  ];

  runSequence(bootSequence, "system", { commandLabel: "boot sequence" }).then(() => {
    focusInput();
    if (requested) {
      submitCommand(requested, { fromBoot: true });
    }
  });
}

function autoUpdateClock() {
  const now = new Date();
  clockNode.textContent = now.toLocaleString("zh-CN", {
    hour12: false,
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function bindShareAndTheme() {
  shareButton.addEventListener("click", () => {
    copyShareLink(state.activeCommand);
  });

  themeButton.addEventListener("click", () => {
    cycleTheme();
  });
}

function renderQuickCommands() {
  const shortcuts = ["help", "about", "projects", "skills", "contact", "theme", "resume"];
  quickCommandList.innerHTML = "";
  shortcuts.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = command;
    button.addEventListener("click", () => submitCommand(command));
    quickCommandList.appendChild(button);
  });
}

function focusInput() {
  input.focus({ preventScroll: true });
}

function getRequestedCommand() {
  const searchParams = new URLSearchParams(window.location.search);
  const fromQuery = searchParams.get("cmd");
  if (fromQuery) {
    return decodeURIComponent(fromQuery.trim());
  }

  const hash = window.location.hash.replace(/^#/, "").trim();
  if (!hash) {
    return "";
  }

  if (hash.startsWith("cmd=")) {
    return decodeURIComponent(hash.slice(4).trim());
  }

  return decodeURIComponent(hash);
}

function runSequence(lines, kind, options = {}) {
  return lines.reduce((promise, line, index) => {
    return promise.then(() => {
      if (index > 0) {
        return wait(130).then(() => appendEntry(line, kind, options));
      }
      return appendEntry(line, kind, options);
    });
  }, Promise.resolve());
}

function submitCommand(rawCommand, options = {}) {
  const commandLine = String(rawCommand || "").trim();
  if (!commandLine) {
    focusInput();
    return Promise.resolve();
  }

  if (!options.fromHistory) {
    state.history.push(commandLine);
    state.historyIndex = state.history.length;
  }

  state.activeCommand = commandLine;
  input.value = "";
  state.tabState = {
    query: "",
    matches: [],
    index: 0,
    timestamp: 0,
  };

  appendCommandEcho(commandLine);

  const [commandName, ...args] = commandLine.split(/\s+/);
  const normalized = commandName.toLowerCase();

  return handleCommand(normalized, args, commandLine).finally(() => {
    focusInput();
  });
}

function appendCommandEcho(commandLine) {
  const entry = createEntry("command");
  entry.appendChild(createLine(`${promptText} ${commandLine}`));
  output.appendChild(entry);
  scrollToBottom();
}

async function handleCommand(commandName, args, rawCommand) {
  switch (commandName) {
    case "help":
      await printHelp();
      break;
    case "about":
      await printAbout();
      break;
    case "projects":
      await printProjects();
      break;
    case "project":
    case "open":
      await printProjectDetail(args.join(" "));
      break;
    case "skills":
      await printSkills();
      break;
    case "contact":
      await printContact();
      break;
    case "theme":
      await setTheme(args[0]);
      break;
    case "resume":
      await downloadResume();
      break;
    case "clear":
      clearOutput();
      await appendEntry("Terminal cleared. Ready for the next command.", "system");
      break;
    case "status":
      await printStatus();
      break;
    case "matrix":
      await triggerMatrixMode();
      break;
    case "hack":
      await printHackMode();
      break;
    case "secret":
      await printSecret();
      break;
    case "echo":
      await appendEntry(args.join(" ") || "", "system");
      break;
    default:
      await appendEntry(
        `Unknown command: ${commandName}. Type help to see the full command list.`,
        "error"
      );
  }

  appendShareFooter(rawCommand);
}

async function printHelp() {
  await runSequence(
    [
      "Available commands:",
      "help about projects project <id> skills contact theme resume status matrix hack secret clear",
    ],
    "system"
  );

  const entry = createEntry("system");
  const title = createLine("Quick references");
  title.classList.add("accent");
  entry.appendChild(title);

  const list = document.createElement("div");
  list.className = "command-help";
  commandList.slice(0, 8).forEach((command) => {
    const card = document.createElement("article");
    card.className = "help-card";
    const heading = document.createElement("h3");
    heading.textContent = command;
    const body = document.createElement("p");
    body.textContent = commandDescription(command);
    card.append(heading, body);
    list.appendChild(card);
  });

  entry.appendChild(list);
  output.appendChild(entry);
  scrollToBottom();
}

async function printAbout() {
  const lines = [
    `${profile.name} is a frontend engineer who likes turning product context into a clear interface.`,
    `Location: ${profile.location}`,
    `Focus: portfolio systems, launch pages, motion-rich storytelling, and fast shipping.`,
  ];
  await runSequence(lines, "system");
}

async function printProjects() {
  const entry = createEntry("system");
  entry.appendChild(createLine("Projects"));
  const grid = document.createElement("div");
  grid.className = "project-grid";

  projects.forEach((project) => {
    const card = document.createElement("article");
    card.className = "project-card";

    const heading = document.createElement("h3");
    heading.textContent = project.name;

    const summary = document.createElement("p");
    summary.textContent = project.summary;

    const meta = document.createElement("div");
    meta.className = "meta";
    project.stack.forEach((item) => {
      meta.appendChild(createTag(item));
    });

    const actions = document.createElement("div");
    actions.className = "inline-row";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "project-button";
    openButton.textContent = `open ${project.id}`;
    openButton.addEventListener("click", () => submitCommand(`project ${project.id}`));

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "project-button";
    copyButton.textContent = "copy link";
    copyButton.addEventListener("click", () => copyShareLink(`project ${project.id}`));

    actions.append(openButton, copyButton);
    card.append(heading, summary, meta, actions);
    grid.appendChild(card);
  });

  entry.appendChild(grid);
  output.appendChild(entry);
  scrollToBottom();
}

async function printProjectDetail(target) {
  const project = findProject(target);
  if (!project) {
    await appendEntry(
      `Project not found. Try one of these ids: ${projects.map((item) => item.id).join(", ")}.`,
      "error"
    );
    return;
  }

  const entry = createEntry("system");
  entry.appendChild(createLine(project.name));

  const summary = document.createElement("p");
  summary.className = "line";
  summary.textContent = project.detail;

  const meta = document.createElement("div");
  meta.className = "tag-list";
  project.stack.forEach((item) => meta.appendChild(createTag(item)));

  const actions = document.createElement("div");
  actions.className = "inline-row";

  const siteButton = document.createElement("a");
  siteButton.className = "inline-button";
  siteButton.href = project.link;
  siteButton.target = "_blank";
  siteButton.rel = "noreferrer";
  siteButton.textContent = "open live demo";

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "inline-button";
  copyButton.textContent = "copy share link";
  copyButton.addEventListener("click", () => copyShareLink(`project ${project.id}`));

  actions.append(siteButton, copyButton);
  entry.append(summary, meta, actions);
  output.appendChild(entry);
  scrollToBottom();
}

async function printSkills() {
  const entry = createEntry("system");
  entry.appendChild(createLine("Skills"));

  Object.entries(skills).forEach(([group, items]) => {
    const card = document.createElement("article");
    card.className = "contact-card";
    const heading = document.createElement("h3");
    heading.textContent = group;
    const list = document.createElement("div");
    list.className = "tag-list";
    items.forEach((item) => list.appendChild(createTag(item)));
    card.append(heading, list);
    entry.appendChild(card);
  });

  output.appendChild(entry);
  scrollToBottom();
}

async function printContact() {
  const entry = createEntry("system");
  entry.appendChild(createLine("Contact"));

  const card = document.createElement("article");
  card.className = "contact-card";
  card.innerHTML = `
    <h3>${profile.name}</h3>
    <p>${profile.title}</p>
    <p>${profile.location}</p>
  `;

  const links = document.createElement("div");
  links.className = "contact-links";

  links.append(
    createAnchor(`mailto:${profile.email}`, "email"),
    createAnchor(`https://${profile.github}`, "github"),
    createAnchor(`https://${profile.website}`, "site")
  );

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "inline-button";
  copyButton.textContent = "copy email";
  copyButton.addEventListener("click", async () => {
    await navigator.clipboard.writeText(profile.email);
    await appendEntry(`Copied ${profile.email} to clipboard.`, "system");
  });

  card.append(links, copyButton);
  entry.appendChild(card);
  output.appendChild(entry);
  scrollToBottom();
}

async function setTheme(requestedTheme) {
  const normalized = (requestedTheme || "").toLowerCase();
  if (!normalized || normalized === "list") {
    await appendEntry(`Themes: ${themes.join(", ")}`, "system");
    return;
  }

  if (normalized === "next") {
    cycleTheme();
    await appendEntry(`Theme switched to ${getCurrentTheme()}.`, "system");
    return;
  }

  const theme = themes.includes(normalized) ? normalized : null;
  if (!theme) {
    await appendEntry(`Unknown theme ${requestedTheme}. Available themes: ${themes.join(", ")}.`, "error");
    return;
  }

  document.body.dataset.theme = theme;
  state.currentThemeIndex = themes.indexOf(theme);
  statusTheme.textContent = theme;
  await appendEntry(`Theme switched to ${theme}.`, "system");
}

async function downloadResume() {
  const pdfBytes = buildResumePdf([
    `${profile.name}`,
    profile.title,
    `Location: ${profile.location}`,
    `Email: ${profile.email}`,
    "",
    "Highlights",
    "- Product-focused frontend work",
    "- Terminal-inspired portfolio systems",
    "- Motion, accessibility, and fast interaction design",
  ]);

  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = profile.resumeName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 3000);
  await appendEntry(`Resume download started as ${profile.resumeName}.`, "system");
}

async function printStatus() {
  const lines = [
    `User: ${profile.name}`,
    `Role: ${profile.title}`,
    `Location: ${profile.location}`,
    `Theme: ${getCurrentTheme()}`,
    `Uptime: ${Math.floor(performance.now() / 1000)}s`,
  ];
  await runSequence(lines, "system");
}

async function triggerMatrixMode() {
  document.body.classList.add("matrix-mode");
  await runSequence(
    [
      "Wake up, console.",
      "The terminal is now in matrix mode for a few seconds.",
    ],
    "system"
  );
  window.setTimeout(() => document.body.classList.remove("matrix-mode"), 4500);
}

async function printHackMode() {
  document.body.dataset.theme = "neon";
  state.currentThemeIndex = themes.indexOf("neon");
  statusTheme.textContent = "neon";
  await runSequence(
    [
      "[ACCESS GRANTED]",
      "Not really hacking. Just a dramatic mode switch with a better color palette.",
    ],
    "system"
  );
}

async function printSecret() {
  await runSequence(
    [
      "Secret unlocked:",
      "The best portfolio is not a gallery. It is a conversation with a personality.",
    ],
    "system"
  );
}

function appendShareFooter(rawCommand) {
  const entry = createEntry("system");
  entry.classList.add("entry", "system");

  const text = createLine("Share this view or copy a direct link.");
  text.classList.add("muted");
  entry.appendChild(text);

  const actions = document.createElement("div");
  actions.className = "inline-row";

  const copyButton = document.createElement("button");
  copyButton.type = "button";
  copyButton.className = "copy-button";
  copyButton.textContent = "copy link";
  copyButton.addEventListener("click", () => copyShareLink(rawCommand));

  const openLink = document.createElement("a");
  openLink.className = "copy-button";
  openLink.href = buildShareUrl(rawCommand);
  openLink.textContent = "open link";

  actions.append(copyButton, openLink);
  entry.appendChild(actions);
  output.appendChild(entry);
  scrollToBottom();
}

function appendEntry(text, kind, options = {}) {
  const entry = createEntry(kind);
  entry.appendChild(createLine(text, options.className));
  output.appendChild(entry);
  scrollToBottom();
  return Promise.resolve();
}

function createEntry(kind) {
  const entry = document.createElement("article");
  entry.className = `entry ${kind}`;
  return entry;
}

function createLine(text, className) {
  const paragraph = document.createElement("p");
  paragraph.className = `line ${className || ""}`.trim();
  paragraph.textContent = text;
  return paragraph;
}

function createTag(text) {
  const span = document.createElement("span");
  span.className = "tag";
  span.textContent = text;
  return span;
}

function createAnchor(href, label) {
  const link = document.createElement("a");
  link.className = "inline-button";
  link.href = href;
  link.target = href.startsWith("mailto:") ? "_self" : "_blank";
  link.rel = "noreferrer";
  link.textContent = label;
  return link;
}

function findProject(target) {
  const normalized = String(target || "").trim().toLowerCase();
  if (!normalized) {
    return projects[0];
  }

  return projects.find((project) => {
    return project.id === normalized || project.name.toLowerCase().includes(normalized);
  });
}

function commandDescription(command) {
  const descriptions = {
    help: "List available commands and shortcuts.",
    about: "Read the short bio and positioning.",
    projects: "Browse the featured project list.",
    project: "Open one project with more detail.",
    skills: "See grouped skill areas.",
    contact: "Find social links and email.",
    theme: "Switch between terminal themes.",
    resume: "Download a PDF resume generated in-browser.",
  };

  return descriptions[command] || "";
}

function cycleTheme() {
  state.currentThemeIndex = (state.currentThemeIndex + 1) % themes.length;
  const nextTheme = themes[state.currentThemeIndex];
  document.body.dataset.theme = nextTheme;
  statusTheme.textContent = nextTheme;
}

function getCurrentTheme() {
  return document.body.dataset.theme || themes[state.currentThemeIndex];
}

async function copyShareLink(commandLine) {
  const url = buildShareUrl(commandLine || state.activeCommand);
  try {
    await navigator.clipboard.writeText(url);
    await appendEntry("Share link copied to clipboard.", "system");
  } catch {
    await appendEntry(`Share link: ${url}`, "system");
  }
}

function buildShareUrl(commandLine) {
  const url = new URL(window.location.href);
  url.searchParams.set("cmd", commandLine || state.activeCommand || "help");
  url.hash = "";
  return url.toString();
}

function clearOutput() {
  output.innerHTML = "";
}

function scrollToBottom() {
  output.scrollTop = output.scrollHeight;
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function formatTimestamp(date) {
  return date.toLocaleString("zh-CN", {
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildResumePdf(lines) {
  const objects = [];
  const addObject = (body) => {
    const id = objects.length + 1;
    objects.push(`${id} 0 obj\n${body}\nendobj\n`);
    return id;
  };

  const escapedLines = lines.map((line) => line.replace(/[\\()]/g, "\\$&"));
  const streamContent = [
    "BT",
    "/F1 24 Tf",
    "72 760 Td",
    `(${escapedLines[0] || profile.name}) Tj`,
    "/F1 14 Tf",
    "0 -28 Td",
    `(${escapedLines[1] || profile.title}) Tj`,
    "/F1 11 Tf",
    "0 -22 Td",
    `(${escapedLines[2] || ""}) Tj`,
    "0 -18 Td",
    `(${escapedLines[3] || ""}) Tj`,
    "0 -28 Td",
    `(${escapedLines[5] || "Highlights"}) Tj`,
    "0 -18 Td",
    `(${escapedLines[6] || ""}) Tj`,
    "0 -16 Td",
    `(${escapedLines[7] || ""}) Tj`,
    "0 -16 Td",
    `(${escapedLines[8] || ""}) Tj`,
    "ET",
  ].join("\n");

  const content = streamContent + "\n";
  const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const contentId = addObject(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
  const pageId = addObject(
    `<< /Type /Page /Parent 4 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`
  );
  const pagesId = addObject(`<< /Type /Pages /Kids [${pageId} 0 R] /Count 1 >>`);
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const header = "%PDF-1.4\n";
  const body = objects.join("");
  const offsets = [0];
  let cursor = header.length;
  for (const object of objects) {
    offsets.push(cursor);
    cursor += object.length;
  }

  const xrefStart = header.length + body.length;
  const xrefLines = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `),
    "trailer",
    `<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>`,
    "startxref",
    String(xrefStart),
    "%%EOF",
  ];

  return header + body + xrefLines.join("\n");
}

input.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    applyAutocomplete();
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    navigateHistory(-1);
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    navigateHistory(1);
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitCommand(input.value);
});

document.addEventListener("click", () => {
  focusInput();
});

function applyAutocomplete() {
  const raw = input.value.trim();
  const now = Date.now();
  const baseQuery = raw.toLowerCase();
  const candidates = commandList.filter((command) => command.startsWith(baseQuery));

  if (!raw) {
    input.value = commandList[0];
    return;
  }

  if (!candidates.length) {
    return;
  }

  if (candidates.length === 1) {
    input.value = candidates[0] + (candidates[0] === "project" || candidates[0] === "theme" ? " " : "");
    input.setSelectionRange(input.value.length, input.value.length);
    return;
  }

  if (state.tabState.query === raw && now - state.tabState.timestamp < 1000) {
    const current = candidates[(state.tabState.index + 1) % candidates.length];
    state.tabState.index = (state.tabState.index + 1) % candidates.length;
    input.value = current;
    input.setSelectionRange(input.value.length, input.value.length);
    return;
  }

  state.tabState = {
    query: raw,
    matches: candidates,
    index: 0,
    timestamp: now,
  };
  input.value = candidates[0];
  input.setSelectionRange(input.value.length, input.value.length);
}

function navigateHistory(direction) {
  if (!state.history.length) {
    return;
  }

  state.historyIndex = Math.max(
    0,
    Math.min(state.history.length, state.historyIndex + direction)
  );

  if (state.historyIndex >= state.history.length) {
    input.value = "";
    return;
  }

  input.value = state.history[state.historyIndex];
  input.setSelectionRange(input.value.length, input.value.length);
}
