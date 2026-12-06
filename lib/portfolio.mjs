// Portfolio validation, suggestions and JSON import/export. Project #95.

export const TEMPLATES = ["minimal", "bold", "terminal"];
export const THEMES = ["midnight", "paper", "forest"];

export const DEFAULT_PROFILE = {
  name: "Manzi",
  role: "Full-stack developer",
  bio: "I build small, useful products and document the process in public.",
  location: "Kigali, Rwanda",
  skills: ["JavaScript", "Node.js", "CSS", "PostgreSQL"],
  projects: [
    {
      title: "Roadmap 100",
      description: "A public build log of 100 projects, one repository at a time.",
      link: "https://github.com/Manzi-ol"
    },
    {
      title: "Code Judge",
      description: "A JavaScript judge that runs submissions in an isolated child process.",
      link: "https://github.com/Manzi-ol/code-judge"
    }
  ],
  links: [
    { label: "GitHub", url: "https://github.com/Manzi-ol" },
    { label: "Email", url: "mailto:manzi.dior@gmail.com" }
  ],
  template: "minimal",
  theme: "midnight"
};

export function parseList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value || "")
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function isValidUrl(value) {
  const text = String(value || "").trim();
  if (!text) return true;
  if (text.startsWith("mailto:")) return /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text);
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateProfile(input) {
  const source = input && typeof input === "object" ? input : {};
  const errors = {};
  const name = String(source.name || "").trim();
  if (!name) errors.name = "Name is required.";
  else if (name.length > 80) errors.name = "Name must be 80 characters or fewer.";

  const role = String(source.role || "").trim();
  if (role.length > 100) errors.role = "Role must be 100 characters or fewer.";

  const bio = String(source.bio || "").trim();
  if (bio.length > 600) errors.bio = "Bio must be 600 characters or fewer.";

  const location = String(source.location || "").trim();
  if (location.length > 80) errors.location = "Location must be 80 characters or fewer.";

  const skills = parseList(source.skills).slice(0, 20);
  if (skills.some((skill) => skill.length > 40)) errors.skills = "Each skill must be 40 characters or fewer.";

  const projects = (Array.isArray(source.projects) ? source.projects : [])
    .slice(0, 8)
    .map((project) => ({
      title: String(project?.title || "").trim(),
      description: String(project?.description || "").trim(),
      link: String(project?.link || "").trim()
    }));
  if (projects.some((project) => project.title.length > 80)) errors.projects = "Project titles must be 80 characters or fewer.";
  if (projects.some((project) => project.description.length > 300)) errors.projects = "Project descriptions must be 300 characters or fewer.";
  if (projects.some((project) => !isValidUrl(project.link))) errors.projects = "Project links must be http(s) URLs.";

  const links = (Array.isArray(source.links) ? source.links : [])
    .slice(0, 8)
    .map((link) => ({
      label: String(link?.label || "").trim(),
      url: String(link?.url || "").trim()
    }));
  if (links.some((link) => !link.label)) errors.links = "Every link needs a label.";
  if (links.some((link) => !isValidUrl(link.url))) errors.links = "Links must be http(s) or mailto URLs.";

  const template = TEMPLATES.includes(source.template) ? source.template : "minimal";
  const theme = THEMES.includes(source.theme) ? source.theme : "midnight";

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    profile: {
      name,
      role,
      bio,
      location,
      skills,
      projects: projects.filter((project) => project.title),
      links: links.filter((link) => link.label || link.url),
      template,
      theme
    }
  };
}

export function generateTagline(profile) {
  const role = String(profile?.role || "").trim();
  const skills = parseList(profile?.skills);
  if (role && skills.length >= 2) {
    return role + " focused on " + skills.slice(0, 2).join(" and ") + ".";
  }
  if (role) return role + " who ships thoughtful, working software.";
  if (skills.length) return "Builder working with " + skills.slice(0, 3).join(", ") + ".";
  return "Builder, learner, and maker of small useful things.";
}

export function suggestCopy(profile) {
  const name = String(profile?.name || "You").trim() || "You";
  const role = String(profile?.role || "developer").trim() || "developer";
  const skills = parseList(profile?.skills);
  const firstProject = Array.isArray(profile?.projects) ? profile.projects.find((p) => p?.title) : null;
  const tagline = generateTagline(profile);
  const bio =
    "I am " + name + ", a " + role.toLowerCase() + ". I like turning fuzzy ideas into " +
    "small, reliable products. Lately I have been working with " +
    (skills.slice(0, 3).join(", ") || "plain JavaScript and the web platform") +
    ", and I care about clear interfaces, honest tests and docs that help the next person.";
  const project = firstProject
    ? "Built " + firstProject.title + ": " + (firstProject.description || "a focused project with a working demo and tests.").replace(/\.$/, "") + "."
    : "Built a focused project with a working demo, tests and a short write-up.";
  return { tagline, bio, project };
}

export function exportProfile(profile) {
  const validated = validateProfile(profile);
  const data = { version: 1, exportedAt: new Date().toISOString(), profile: validated.profile };
  return JSON.stringify(data, null, 2);
}

export function importProfile(text) {
  let parsed;
  try {
    parsed = JSON.parse(String(text));
  } catch {
    return { ok: false, errors: { json: "That is not valid JSON." }, profile: null };
  }
  const source = parsed && parsed.profile ? parsed.profile : parsed;
  const validated = validateProfile(source);
  return { ok: validated.ok, errors: validated.errors, profile: validated.profile };
}

export function portfolioTitle(profile) {
  return slugify(profile?.name || "portfolio") || "portfolio";
}