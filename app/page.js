"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_PROFILE,
  TEMPLATES,
  THEMES,
  exportProfile,
  importProfile,
  suggestCopy,
  validateProfile
} from "../lib/portfolio.mjs";

const STORAGE_KEY = "portfolio-builder:v1";
const EMPTY_PROJECT = { title: "", description: "", link: "" };

function download(name, text) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function Page() {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const result = importProfile(saved);
        if (result.ok) setProfile(result.profile);
      }
    } catch {
      /* storage unavailable */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, exportProfile(profile));
    } catch {
      /* ignore quota errors */
    }
  }, [profile, loaded]);

  const validation = useMemo(() => validateProfile(profile), [profile]);
  const suggestions = useMemo(() => suggestCopy(validation.profile), [validation.profile]);

  function update(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function updateProject(index, field, value) {
    setProfile((current) => {
      const projects = current.projects.map((project, i) => (i === index ? { ...project, [field]: value } : project));
      return { ...current, projects };
    });
  }

  function addProject() {
    setProfile((current) => ({ ...current, projects: [...current.projects, { ...EMPTY_PROJECT }] }));
  }

  function removeProject(index) {
    setProfile((current) => ({ ...current, projects: current.projects.filter((_, i) => i !== index) }));
  }

  function updateLink(index, field, value) {
    setProfile((current) => {
      const links = current.links.map((link, i) => (i === index ? { ...link, [field]: value } : link));
      return { ...current, links };
    });
  }

  async function onImport(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importProfile(text);
    if (result.ok) {
      setProfile(result.profile);
      setMessage("Imported " + file.name + ".");
    } else {
      setMessage("Import failed: " + Object.values(result.errors).join(" "));
    }
    event.target.value = "";
  }

  async function enrich() {
    setAiBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: validation.profile })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "request failed");
      setProfile((current) => ({ ...current, bio: data.suggestion }));
      setMessage("Bio replaced with the AI suggestion.");
    } catch (error) {
      setMessage(error.message + " Local suggestions are still available.");
    } finally {
      setAiBusy(false);
    }
  }

  const p = validation.profile;
  const previewClass = "preview theme-" + p.theme + " template-" + p.template;

  return (
    <main className="app">
      <header className="app-head">
        <div>
          <h1>Portfolio Builder</h1>
          <p>Write once, preview instantly, export as JSON. Everything works offline.</p>
        </div>
        <div className="head-actions">
          <label className="file-button">
            Import JSON
            <input type="file" accept="application/json,.json" onChange={onImport} hidden />
          </label>
          <button className="ghost" onClick={() => download("portfolio.json", exportProfile(p))}>Export JSON</button>
          <button className="ghost" onClick={() => { setProfile(DEFAULT_PROFILE); setMessage("Reset to the sample profile."); }}>Reset</button>
        </div>
      </header>

      {message && <p className="flash">{message}</p>}

      <div className="columns">
        <section className="panel form">
          <h2>Your details</h2>
          <label>Name {validation.errors.name && <em>{validation.errors.name}</em>}
            <input value={profile.name} onChange={(e) => update("name", e.target.value)} maxLength={80} />
          </label>
          <label>Role
            <input value={profile.role} onChange={(e) => update("role", e.target.value)} maxLength={100} placeholder="Full-stack developer" />
          </label>
          <label>Location
            <input value={profile.location} onChange={(e) => update("location", e.target.value)} maxLength={80} placeholder="Kigali, Rwanda" />
          </label>
          <label>Bio {validation.errors.bio && <em>{validation.errors.bio}</em>}
            <textarea rows={4} value={profile.bio} onChange={(e) => update("bio", e.target.value)} maxLength={600} />
            <span className="counter">{profile.bio.length}/600</span>
          </label>
          <div className="suggest">
            <button type="button" className="ghost small" onClick={() => update("bio", suggestions.bio)}>Use suggested bio</button>
            <button type="button" className="ghost small" disabled={aiBusy} onClick={enrich}>{aiBusy ? "Asking..." : "Enrich with OpenAI (optional)"}</button>
          </div>

          <label>Skills (comma separated) {validation.errors.skills && <em>{validation.errors.skills}</em>}
            <input value={Array.isArray(profile.skills) ? profile.skills.join(", ") : profile.skills} onChange={(e) => update("skills", e.target.value)} placeholder="JavaScript, Node.js, CSS" />
          </label>

          <div className="section-head"><h3>Projects</h3><button type="button" className="ghost small" onClick={addProject}>Add project</button></div>
          {validation.errors.projects && <p className="error">{validation.errors.projects}</p>}
          {profile.projects.map((project, index) => (
            <div className="project-row" key={index}>
              <input value={project.title} onChange={(e) => updateProject(index, "title", e.target.value)} placeholder="Project title" />
              <input value={project.link} onChange={(e) => updateProject(index, "link", e.target.value)} placeholder="https://github.com/..." />
              <textarea rows={2} value={project.description} onChange={(e) => updateProject(index, "description", e.target.value)} placeholder="One line about what it does" />
              <button type="button" className="ghost small danger" onClick={() => removeProject(index)}>Remove</button>
            </div>
          ))}

          <div className="section-head"><h3>Links</h3><button type="button" className="ghost small" onClick={() => setProfile((c) => ({ ...c, links: [...c.links, { label: "", url: "" }] }))}>Add link</button></div>
          {validation.errors.links && <p className="error">{validation.errors.links}</p>}
          {profile.links.map((link, index) => (
            <div className="link-row" key={index}>
              <input value={link.label} onChange={(e) => updateLink(index, "label", e.target.value)} placeholder="GitHub" />
              <input value={link.url} onChange={(e) => updateLink(index, "url", e.target.value)} placeholder="https://..." />
              <button type="button" className="ghost small danger" onClick={() => setProfile((c) => ({ ...c, links: c.links.filter((_, i) => i !== index) }))}>x</button>
            </div>
          ))}

          <div className="section-head"><h3>Look</h3></div>
          <div className="choice-row">
            <div>
              <span className="choice-label">Template</span>
              <div className="segmented">
                {TEMPLATES.map((t) => <button key={t} type="button" className={p.template === t ? "active" : ""} onClick={() => update("template", t)}>{t}</button>)}
              </div>
            </div>
            <div>
              <span className="choice-label">Theme</span>
              <div className="segmented">
                {THEMES.map((t) => <button key={t} type="button" className={p.theme === t ? "active" : ""} onClick={() => update("theme", t)}>{t}</button>)}
              </div>
            </div>
          </div>
        </section>

        <section className="panel preview-panel">
          <div className="preview-bar"><span>Live preview</span><code>{validation.ok ? "saved" : "fix errors"}</code></div>
          <div className={previewClass}>
            <header className="hero">
              <div>
                <p className="kicker">{p.role || "Your role"}</p>
                <h2>{p.name || "Your name"}</h2>
                <p className="tagline">{suggestions.tagline}</p>
                {p.location && <p className="location">{p.location}</p>}
              </div>
            </header>
            {p.bio && <p className="bio">{p.bio}</p>}
            {p.skills.length > 0 && (
              <div className="chips">{p.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
            )}
            {p.projects.length > 0 && (
              <div className="projects">
                <h3>Selected work</h3>
                {p.projects.map((project, i) => (
                  <article key={i}>
                    <h4>{project.title || "Untitled project"}</h4>
                    <p>{project.description || "Add a one-line description."}</p>
                    {project.link && <a href={project.link} target="_blank" rel="noreferrer">View project</a>}
                  </article>
                ))}
              </div>
            )}
            {p.links.length > 0 && (
              <footer className="links">
                {p.links.map((link, i) => link.url ? <a key={i} href={link.url} target="_blank" rel="noreferrer">{link.label}</a> : null)}
              </footer>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}