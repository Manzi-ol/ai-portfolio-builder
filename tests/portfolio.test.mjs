import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROFILE,
  exportProfile,
  generateTagline,
  importProfile,
  isValidUrl,
  parseList,
  slugify,
  suggestCopy,
  validateProfile
} from "../lib/portfolio.mjs";

test("parseList handles arrays and comma/newline strings", () => {
  assert.deepEqual(parseList("JS, Node.js\nCSS"), ["JS", "Node.js", "CSS"]);
  assert.deepEqual(parseList(["a ", " b ", ""]), ["a", "b"]);
  assert.deepEqual(parseList(undefined), []);
});

test("slugify normalizes names", () => {
  assert.equal(slugify("Manzi Dior"), "manzi-dior");
  assert.equal(slugify("  Hello, World!  "), "hello-world");
  assert.equal(slugify("Cafe\u0301 Studio"), "cafe-studio");
  assert.equal(slugify(""), "");
});

test("url validation accepts http(s) and mailto only", () => {
  assert.equal(isValidUrl("https://github.com/Manzi-ol"), true);
  assert.equal(isValidUrl("mailto:manzi.dior@gmail.com"), true);
  assert.equal(isValidUrl("javascript:alert(1)"), false);
  assert.equal(isValidUrl("not a url"), false);
  assert.equal(isValidUrl(""), true);
});

test("validation requires a name and normalizes lists", () => {
  const missing = validateProfile({ ...DEFAULT_PROFILE, name: "  " });
  assert.equal(missing.ok, false);
  assert.match(missing.errors.name, /required/);

  const valid = validateProfile({ ...DEFAULT_PROFILE, skills: "JS, CSS, SQL" });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.profile.skills, ["JS", "CSS", "SQL"]);
});

test("validation rejects unsafe project links", () => {
  const result = validateProfile({
    ...DEFAULT_PROFILE,
    projects: [{ title: "Bad", description: "x", link: "javascript:alert(1)" }]
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.projects, /http/);
});

test("tagline and suggestions are deterministic", () => {
  const a = suggestCopy(DEFAULT_PROFILE);
  const b = suggestCopy(DEFAULT_PROFILE);
  assert.deepEqual(a, b);
  assert.match(generateTagline(DEFAULT_PROFILE), /Full-stack developer/);
  assert.match(a.bio, /Manzi/);
  assert.match(a.project, /Roadmap 100/);
});

test("export and import round trip", () => {
  const text = exportProfile(DEFAULT_PROFILE);
  assert.match(text, /"version": 1/);
  const back = importProfile(text);
  assert.equal(back.ok, true);
  assert.equal(back.profile.name, "Manzi");
  assert.equal(back.profile.skills.length, 4);
  assert.equal(back.profile.template, "minimal");
});

test("import reports invalid json and invalid profiles", () => {
  const broken = importProfile("{nope");
  assert.equal(broken.ok, false);
  assert.match(broken.errors.json, /valid JSON/);

  const invalid = importProfile(JSON.stringify({ profile: { ...DEFAULT_PROFILE, name: "" } }));
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.name);
});