// ============================================================
// Waypoint — AI Career Mentor & Resume Assistant
// Frontend logic: renders the tool nav ("the path"), builds
// each tool's form, calls the FastAPI backend, and renders results.
// ============================================================

const API_BASE = "http://127.0.0.1:8000";

// ---- Icons (simple stroke SVGs, one per tool) -----------------------------

const ICONS = {
  "resume-review": '<path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  "resume-improve": '<path d="M4 20 15 9l3 3L7 23H4v-3Z"/><path d="M14 7l3-3 3 3-3 3"/>',
  "ats-score": '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  "interview-questions": '<path d="M4 5h16v11H8l-4 4V5Z"/><path d="M9 9h6M9 12h4"/>',
  "career-roadmap": '<path d="M3 20c4-1 4-6 8-6s4 5 8 5"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="18" r="1.5"/>',
  "cover-letter": '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
  "linkedin-summary": '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 10v6M8 8v.01M12 16v-4a2 2 0 0 1 4 0v4"/>',
  "skill-gap": '<path d="M12 3v6M12 15v6M3 12h6M15 12h6"/><circle cx="12" cy="12" r="2.5"/>',
  "learning-roadmap": '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z"/><path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H12v16h5.5a2.5 2.5 0 0 0 2.5-2.5v-11Z"/>',
  "daily-tasks": '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 2.5 2.5L16 9"/>',
};

function iconSvg(id, size = 15) {
  const paths = ICONS[id] || ICONS["resume-review"];
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

// ---- Tool definitions -----------------------------------------------------
// Each tool declares its own extra fields. resume_text is shared/global
// and only shown when needsResume is true.

const TOOLS = [
  {
    id: "resume-review",
    title: "Resume Review",
    hint: "Get an honest read",
    desc: "Paste your resume and get a recruiter's honest read on it.",
    endpoint: "/api/resume-review",
    needsResume: true,
    fields: [
      { name: "target_role", label: "Target role (optional)", type: "text", placeholder: "e.g. Generative AI Engineer" },
    ],
    render: renderResumeReview,
  },
  {
    id: "resume-improve",
    title: "Improve My Resume",
    hint: "Bullet-by-bullet rewrites",
    desc: "See exactly which lines are weak, and how to rewrite them.",
    endpoint: "/api/resume-improve",
    needsResume: true,
    fields: [
      { name: "target_role", label: "Target role (optional)", type: "text", placeholder: "e.g. AI Application Developer" },
    ],
    render: renderResumeImprove,
  },
  {
    id: "ats-score",
    title: "ATS Score Estimator",
    hint: "Match against a job post",
    desc: "Estimate how well your resume would clear an ATS filter for a specific job.",
    endpoint: "/api/ats-score",
    needsResume: true,
    fields: [
      { name: "job_description", label: "Job description", type: "textarea", placeholder: "Paste the job description here…", rows: 8, required: true },
    ],
    render: renderATSScore,
  },
  {
    id: "interview-questions",
    title: "Interview Questions",
    hint: "Role-specific practice",
    desc: "Generate realistic interview questions tailored to the role and your resume.",
    endpoint: "/api/interview-questions",
    needsResume: false,
    fields: [
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. Generative AI Engineer", required: true },
      { name: "experience_level", label: "Experience level", type: "select", options: ["fresher", "mid", "senior"] },
      { name: "question_count", label: "Number of questions", type: "number", default: 8 },
      { name: "resume_text", label: "Your resume (optional, improves relevance)", type: "textarea", rows: 6, placeholder: "Paste resume text here to tailor questions…" },
    ],
    render: renderInterviewQuestions,
  },
  {
    id: "career-roadmap",
    title: "Career Roadmap",
    hint: "Your route to the role",
    desc: "A phased, milestone-based plan to move from where you are to your target role.",
    endpoint: "/api/career-roadmap",
    needsResume: false,
    fields: [
      { name: "current_skills", label: "Your current skills", type: "textarea", rows: 4, placeholder: "e.g. Python, NumPy, basic ML, SQL…", required: true },
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. Generative AI Engineer", required: true },
      { name: "experience_level", label: "Experience level", type: "select", options: ["fresher", "mid", "senior"] },
      { name: "timeframe_months", label: "Timeframe (months)", type: "number", default: 6 },
    ],
    render: renderCareerRoadmap,
  },
  {
    id: "cover-letter",
    title: "Cover Letter Generator",
    hint: "Tailored to the job",
    desc: "Generate a cover letter grounded in your resume and a specific job description.",
    endpoint: "/api/cover-letter",
    needsResume: true,
    fields: [
      { name: "company_name", label: "Company name", type: "text", placeholder: "e.g. Acme AI Labs", required: true },
      { name: "tone", label: "Tone", type: "select", options: ["professional", "enthusiastic", "formal"] },
      { name: "job_description", label: "Job description", type: "textarea", rows: 8, placeholder: "Paste the job description here…", required: true },
    ],
    render: renderCoverLetter,
  },
  {
    id: "linkedin-summary",
    title: "LinkedIn Summary",
    hint: "Recruiter-searchable About",
    desc: "Turn your resume into a compelling, keyword-rich LinkedIn About section.",
    endpoint: "/api/linkedin-summary",
    needsResume: true,
    fields: [
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. AI Application Developer", required: true },
      { name: "tone", label: "Tone", type: "select", options: ["professional", "enthusiastic", "formal"] },
    ],
    render: renderLinkedInSummary,
  },
  {
    id: "skill-gap",
    title: "Skill Gap Analysis",
    hint: "What's missing, ranked",
    desc: "See exactly which skills separate you from your target role, ranked by priority.",
    endpoint: "/api/skill-gap",
    needsResume: false,
    fields: [
      { name: "current_skills", label: "Your current skills", type: "textarea", rows: 4, placeholder: "e.g. Python, LangChain basics, Prompt Engineering…", required: true },
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. Generative AI Engineer", required: true },
    ],
    render: renderSkillGap,
  },
  {
    id: "learning-roadmap",
    title: "Learning Roadmap",
    hint: "Week-by-week plan",
    desc: "A structured, week-by-week study plan to close your skill gaps.",
    endpoint: "/api/learning-roadmap",
    needsResume: false,
    fields: [
      { name: "skill_gaps", label: "Skills to learn", type: "textarea", rows: 4, placeholder: "e.g. Vector databases, RAG pipelines, FastAPI deployment…", required: true },
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. Generative AI Engineer", required: true },
      { name: "weekly_hours", label: "Study hours/week", type: "number", default: 10 },
    ],
    render: renderLearningRoadmap,
  },
  {
    id: "daily-tasks",
    title: "Daily Practice Tasks",
    hint: "Today's checklist",
    desc: "A short, concrete practice checklist for today — small steps that compound.",
    endpoint: "/api/daily-tasks",
    needsResume: false,
    fields: [
      { name: "target_role", label: "Target role", type: "text", placeholder: "e.g. Generative AI Engineer", required: true },
      { name: "current_level", label: "Current level", type: "select", options: ["beginner", "intermediate", "advanced"] },
      { name: "focus_area", label: "Focus area (optional)", type: "text", placeholder: "e.g. RAG pipelines, interview prep…" },
    ],
    render: renderDailyTasks,
  },
];

let activeToolId = TOOLS[0].id;
let visitedTools = new Set();

// ---- Navigation -------------------------------------------------------

function buildNav() {
  const nav = document.getElementById("path-nav");
  nav.innerHTML = "";
  TOOLS.forEach((tool, i) => {
    const btn = document.createElement("button");
    btn.className = "step";
    btn.dataset.id = tool.id;
    btn.innerHTML = `
      <span class="step-marker">${String(i + 1).padStart(2, "0")}</span>
      <span class="step-label">
        <span class="step-title"><span class="step-icon">${iconSvg(tool.id)}</span>${tool.title}</span>
        <span class="step-hint">${tool.hint}</span>
      </span>
    `;
    btn.addEventListener("click", () => switchTool(tool.id));
    nav.appendChild(btn);
  });
  refreshNavState();
}

function refreshNavState() {
  document.querySelectorAll(".step").forEach((elm) => {
    elm.classList.toggle("active", elm.dataset.id === activeToolId);
    elm.classList.toggle("visited", visitedTools.has(elm.dataset.id) && elm.dataset.id !== activeToolId);
  });
  updateProgress();
}

function updateProgress() {
  const seen = new Set(visitedTools);
  seen.add(activeToolId);
  const count = seen.size;
  const pct = Math.round((count / TOOLS.length) * 100);
  const countEl = document.getElementById("progress-count");
  const fillEl = document.getElementById("progress-fill");
  if (countEl) countEl.textContent = `${count} / ${TOOLS.length}`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

function switchTool(id) {
  visitedTools.add(activeToolId);
  activeToolId = id;
  refreshNavState();
  renderHeader();
  renderForm();
}

function renderHeader() {
  const tool = TOOLS.find((t) => t.id === activeToolId);
  const index = TOOLS.findIndex((t) => t.id === activeToolId);
  document.getElementById("section-eyebrow").textContent = `Step ${String(index + 1).padStart(2, "0")} / ${TOOLS.length}`;
  document.getElementById("section-title").textContent = tool.title;
  document.getElementById("section-desc").textContent = tool.desc;
  document.getElementById("resume-input-card").style.display = tool.needsResume ? "block" : "none";

  const docIcon = document.getElementById("doc-icon");
  docIcon.innerHTML = iconSvg(tool.id, 22);

  // retrigger entrance animation
  const header = document.querySelector(".doc-header");
  header.style.animation = "none";
  void header.offsetWidth;
  header.style.animation = "";
}

// ---- Form building ------------------------------------------------------

function renderForm() {
  const tool = TOOLS.find((t) => t.id === activeToolId);
  const area = document.getElementById("tool-area");
  area.innerHTML = "";

  const card = document.createElement("section");
  card.className = "card";

  tool.fields.forEach((field) => {
    const group = document.createElement("div");
    group.className = "field-group";
    const label = document.createElement("label");
    label.textContent = field.label;
    group.appendChild(label);

    let input;
    if (field.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = field.rows || 4;
      input.placeholder = field.placeholder || "";
    } else if (field.type === "select") {
      input = document.createElement("select");
      field.options.forEach((opt) => {
        const o = document.createElement("option");
        o.value = opt;
        o.textContent = opt.charAt(0).toUpperCase() + opt.slice(1);
        input.appendChild(o);
      });
    } else {
      input = document.createElement("input");
      input.type = field.type === "number" ? "number" : "text";
      input.placeholder = field.placeholder || "";
      if (field.default !== undefined) input.value = field.default;
    }
    input.id = `field_${field.name}`;
    input.dataset.name = field.name;
    group.appendChild(input);
    card.appendChild(group);
  });

  const btn = document.createElement("button");
  btn.className = "btn-primary";
  btn.innerHTML = `Generate <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
  btn.addEventListener("click", () => runTool(tool));
  card.appendChild(btn);

  area.appendChild(card);

  const resultWrap = document.createElement("div");
  resultWrap.id = "result-wrap";
  area.appendChild(resultWrap);
}

// ---- API calls ------------------------------------------------------

async function runTool(tool) {
  const resultWrap = document.getElementById("result-wrap");
  const btn = document.querySelector(".btn-primary");
  const template = document.getElementById("tpl-result-loading");
  resultWrap.innerHTML = "";
  resultWrap.appendChild(template.content.cloneNode(true));
  btn.disabled = true;

  const payload = {};

  if (tool.needsResume) {
    const resumeText = document.getElementById("resume_text").value.trim();
    if (!resumeText) {
      showError(resultWrap, "Please add your resume text above (paste it or upload a file) before continuing.");
      btn.disabled = false;
      return;
    }
    payload.resume_text = resumeText;
  }

  for (const field of tool.fields) {
    const el = document.getElementById(`field_${field.name}`);
    let val = el.value;
    if (field.type === "number") val = parseInt(val, 10) || field.default || 0;
    if (field.required && !val) {
      showError(resultWrap, `Please fill in "${field.label}" before continuing.`);
      btn.disabled = false;
      return;
    }
    payload[field.name] = val;
  }

  try {
    const res = await fetch(API_BASE + tool.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `Request failed (${res.status})`);
    }
    const data = await res.json();
    resultWrap.innerHTML = "";
    resultWrap.appendChild(tool.render(data));
  } catch (err) {
    showError(resultWrap, err.message || "Something went wrong talking to the backend.");
  } finally {
    btn.disabled = false;
  }
}

function showError(container, message) {
  container.innerHTML = `<div class="result error">⚠ ${escapeHtml(message)}</div>`;
}

function el(html) {
  const div = document.createElement("div");
  div.className = "result";
  div.innerHTML = html;
  return div;
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function listItems(arr) {
  if (!arr || !arr.length) return "<p>None noted.</p>";
  return `<ul>${arr.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`;
}

// ---- Result renderers ------------------------------------------------

function scoreBadge(score, label) {
  const val = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : null;
  return `
    <div class="score-badge">
      <div class="score-ring" style="--pct:${val ?? 0}"><span>${val ?? "—"}</span></div>
      <div><span class="score-label">${escapeHtml(label)}</span><span class="of">out of 100</span></div>
    </div>
  `;
}

function renderResumeReview(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    ${scoreBadge(data.overall_score, "Overall resume score")}
    <p>${escapeHtml(data.summary)}</p>
    <h3>Strengths</h3>${listItems(data.strengths)}
    <h3>Weaknesses</h3>${listItems(data.weaknesses)}
    <h3>Section-by-section feedback</h3>
    ${Object.entries(data.section_feedback || {}).map(([k, v]) => `
      <div class="qa-item"><div class="q-type">${escapeHtml(k.replace(/_/g, " "))}</div><p>${escapeHtml(v)}</p></div>
    `).join("")}
  `);
}

function renderResumeImprove(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    <h3>Suggested rewrites</h3>
    ${(data.improvements || []).map((i) => `
      <div class="imp-item">
        <div class="original">${escapeHtml(i.original)}</div>
        <div class="improved">${escapeHtml(i.improved)}</div>
        <div class="why">${escapeHtml(i.why)}</div>
      </div>
    `).join("") || "<p>No specific rewrites suggested.</p>"}
    <h3>General tips</h3>${listItems(data.general_tips)}
    <h3>Missing sections</h3>${listItems(data.missing_sections)}
  `);
}

function renderATSScore(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    ${scoreBadge(data.ats_score, "ATS match score")}
    <p>${escapeHtml(data.match_summary)}</p>
    <h3>Matched keywords</h3>
    <div>${(data.matched_keywords || []).map((k) => `<span class="pill good">${escapeHtml(k)}</span>`).join("") || "<p>None found.</p>"}</div>
    <h3>Missing keywords</h3>
    <div>${(data.missing_keywords || []).map((k) => `<span class="pill bad">${escapeHtml(k)}</span>`).join("") || "<p>None — good coverage.</p>"}</div>
    <h3>Formatting issues</h3>${listItems(data.formatting_issues)}
    <h3>Recommendations</h3>${listItems(data.recommendations)}
  `);
}

function renderInterviewQuestions(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    ${(data.questions || []).map((q) => `
      <div class="qa-item">
        <div class="q-type">${escapeHtml(q.type)}</div>
        <p><strong>${escapeHtml(q.question)}</strong></p>
        <p>${escapeHtml(q.what_good_answers_cover)}</p>
      </div>
    `).join("") || "<p>No questions generated.</p>"}
  `);
}

function renderCareerRoadmap(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    <p><strong>${escapeHtml(data.goal)}</strong></p>
    ${(data.phases || []).map((p) => `
      <div class="phase-item">
        <div class="phase-title">${escapeHtml(p.phase_title)}</div>
        <div class="phase-duration">${escapeHtml(p.duration)}</div>
        <h3 style="margin-top:8px;">Objectives</h3>${listItems(p.objectives)}
        <h3>Milestones</h3>${listItems(p.milestones)}
      </div>
    `).join("")}
    <h3>Where you'll land</h3>${listItems(data.final_outcomes)}
  `);
}

function renderCoverLetter(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  const text = data.cover_letter || "";
  const div = el(`
    <div class="copy-block" id="cl-text">${escapeHtml(text)}</div>
    <button class="copy-btn" id="cl-copy">Copy to clipboard</button>
  `);
  setTimeout(() => {
    const btn = div.querySelector("#cl-copy");
    if (btn) btn.addEventListener("click", () => copyWithFeedback(btn, text));
  }, 0);
  return div;
}

function copyWithFeedback(btn, text) {
  navigator.clipboard.writeText(text);
  const original = btn.textContent;
  btn.textContent = "Copied ✓";
  btn.classList.add("copied");
  setTimeout(() => { btn.textContent = original; btn.classList.remove("copied"); }, 1600);
}

function renderLinkedInSummary(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  const text = data.linkedin_summary || "";
  const div = el(`
    <div class="copy-block" id="li-text">${escapeHtml(text)}</div>
    <button class="copy-btn" id="li-copy">Copy to clipboard</button>
    <h3>Headline ideas</h3>${listItems(data.headline_suggestions)}
  `);
  setTimeout(() => {
    const btn = div.querySelector("#li-copy");
    if (btn) btn.addEventListener("click", () => copyWithFeedback(btn, text));
  }, 0);
  return div;
}

function renderSkillGap(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    <h3>Skills you already have</h3>
    <div>${(data.have_skills || []).map((s) => `<span class="pill good">${escapeHtml(s)}</span>`).join("") || "<p>None noted.</p>"}</div>
    <h3>Gaps to close</h3>
    ${(data.gap_skills || []).map((g) => `
      <div class="qa-item">
        <div class="q-type">${escapeHtml(g.priority)} priority</div>
        <p><strong>${escapeHtml(g.skill)}</strong></p>
        <p>${escapeHtml(g.why_it_matters)}</p>
      </div>
    `).join("") || "<p>No major gaps found.</p>"}
    <h3>Nice to have</h3>${listItems(data.nice_to_have)}
  `);
}

function renderLearningRoadmap(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    ${(data.weeks || []).map((w) => `
      <div class="week-item">
        <div class="week-title">Week ${w.week}</div>
        <div class="week-focus">${escapeHtml(w.focus)}</div>
        <h3 style="margin-top:8px;">Topics</h3>${listItems(w.topics)}
        <h3>Resources</h3>${listItems(w.suggested_resources)}
        <p><strong>Checkpoint:</strong> ${escapeHtml(w.checkpoint_project)}</p>
      </div>
    `).join("") || "<p>No plan generated.</p>"}
  `);
}

function renderDailyTasks(data) {
  if (data.raw_response) return el(`<p>${escapeHtml(data.raw_response)}</p>`);
  return el(`
    ${(data.tasks || []).map((t) => `
      <div class="task-item">
        <span>${escapeHtml(t.task)}</span>
        <span class="task-meta">${t.estimated_minutes}m · ${escapeHtml(t.category)}</span>
      </div>
    `).join("") || "<p>No tasks generated.</p>"}
    <p style="margin-top:14px;"><em>${escapeHtml(data.motivation_note || "")}</em></p>
  `);
}

// ---- Resume upload -----------------------------------------------------

document.getElementById("resume_file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const hint = document.getElementById("resume_hint");
  hint.textContent = "Extracting text…";
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await fetch(API_BASE + "/api/extract-resume-text", { method: "POST", body: formData });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || "Could not extract text.");
    }
    const data = await res.json();
    document.getElementById("resume_text").value = data.resume_text;
    hint.textContent = `Loaded "${file.name}" — you can still edit the text above.`;
  } catch (err) {
    hint.textContent = `⚠ ${err.message}`;
  }
});

// ---- Backend health check -----------------------------------------------

async function checkHealth() {
  const status = document.getElementById("api-status");
  try {
    const res = await fetch(API_BASE + "/api/health");
    const data = await res.json();
    if (data.gemini_configured) {
      status.textContent = "backend connected";
      status.className = "api-status ok";
    } else {
      status.textContent = "backend up, no API key set";
      status.className = "api-status bad";
    }
  } catch {
    status.textContent = "backend unreachable";
    status.className = "api-status bad";
  }
}

// ---- Init -----------------------------------------------------------

buildNav();
renderHeader();
renderForm();
checkHealth();
