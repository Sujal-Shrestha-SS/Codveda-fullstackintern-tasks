
const API_URL = "http://localhost:5000/api/projects";

const STATUS_LABELS = {
  open: "Open",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const projectsEl = document.getElementById("projects");
const countEl = document.getElementById("count");
const messageEl = document.getElementById("message");
const statusFilter = document.getElementById("status-filter");
const refreshBtn = document.getElementById("refresh-btn");

const form = document.getElementById("project-form");
const formTitle = document.getElementById("form-title");
const formErrors = document.getElementById("form-errors");
const idInput = document.getElementById("project-id");
const titleInput = document.getElementById("title");
const descInput = document.getElementById("description");
const budgetInput = document.getElementById("budget");
const deadlineInput = document.getElementById("deadline");
const statusField = document.getElementById("status-field");
const statusInput = document.getElementById("status");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");

let projects = [];
let messageTimer;

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (networkError) {
    const err = new Error(
      "Cannot reach the server. Is the backend running on " + API_URL + "?"
    );
    err.details = [];
    throw err;
  }

  let body = null;
  try {
    body = await response.json();
  } catch (_) {
    // response had no JSON body
  }

  if (!response.ok) {
    const err = new Error((body && body.error) || "Request failed (" + response.status + ")");
    err.details = (body && body.details) || [];
    throw err;
  }
  return body;
}

function showMessage(text, type = "success") {
  clearTimeout(messageTimer);
  messageEl.textContent = text;
  messageEl.className = "message " + type;
  messageEl.hidden = false;
  messageTimer = setTimeout(() => (messageEl.hidden = true), 4000);
}

function showFormErrors(errors) {
  formErrors.replaceChildren();
  errors.forEach((text) => {
    const li = document.createElement("li");
    li.textContent = text;
    formErrors.appendChild(li);
  });
  formErrors.hidden = errors.length === 0;
}

function setState(html) {
  projectsEl.replaceChildren(html);
}

function stateBlock(text, withSpinner = false) {
  const div = document.createElement("div");
  div.className = "state";
  if (withSpinner) {
    const spinner = document.createElement("div");
    spinner.className = "spinner";
    div.appendChild(spinner);
  }
  const p = document.createElement("p");
  p.textContent = text;
  div.appendChild(p);
  return div;
}

function formatDeadline(value) {
  if (!value) return "No deadline";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return "Due " + date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}


function createCard(project) {
  const card = document.createElement("article");
  card.className = "card project-card";

  const top = document.createElement("div");
  top.className = "project-top";

  const title = document.createElement("h3");
  title.className = "project-title";
  title.textContent = project.title;

  const badge = document.createElement("span");
  badge.className = "badge " + project.status;
  badge.textContent = STATUS_LABELS[project.status] || project.status;

  top.append(title, badge);

  const desc = document.createElement("p");
  desc.className = "project-desc";
  desc.textContent = project.description;

  const meta = document.createElement("div");
  meta.className = "project-meta";
  const budget = document.createElement("span");
  budget.className = "budget";
  budget.textContent = "$" + Number(project.budget).toLocaleString();
  const deadline = document.createElement("span");
  deadline.className = "deadline";
  deadline.textContent = formatDeadline(project.deadline);
  meta.append(budget, deadline);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-ghost btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => startEdit(project));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteProject(project, deleteBtn));

  actions.append(editBtn, deleteBtn);
  card.append(top, desc, meta, actions);
  return card;
}

function renderProjects() {
  countEl.textContent = projects.length ? "(" + projects.length + ")" : "";
  if (projects.length === 0) {
    setState(stateBlock("No projects found. Post the first one below."));
    return;
  }
  projectsEl.replaceChildren(...projects.map(createCard));
}


async function loadProjects() {
  projectsEl.setAttribute("aria-busy", "true");
  setState(stateBlock("Loading projects...", true));
  try {
    const status = statusFilter.value;
    const url = status ? API_URL + "?status=" + encodeURIComponent(status) : API_URL;
    const result = await request(url);
    projects = result.data;
    renderProjects();
  } catch (err) {
    countEl.textContent = "";
    setState(stateBlock(err.message));
  } finally {
    projectsEl.setAttribute("aria-busy", "false");
  }
}

async function deleteProject(project, button) {
  if (!confirm('Delete "' + project.title + '"?')) return;
  button.disabled = true;
  try {
    await request(API_URL + "/" + project.id, { method: "DELETE" });
    if (idInput.value === String(project.id)) resetForm();
    showMessage("Project deleted.");
    await loadProjects();
  } catch (err) {
    button.disabled = false;
    showMessage(err.message, "error");
  }
}


function startEdit(project) {
  idInput.value = project.id;
  titleInput.value = project.title;
  descInput.value = project.description;
  budgetInput.value = project.budget;
  deadlineInput.value = project.deadline ? String(project.deadline).slice(0, 10) : "";
  statusInput.value = project.status;

  statusField.hidden = false;
  formTitle.textContent = "Edit project";
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  showFormErrors([]);
  document.getElementById("form-section").scrollIntoView({ behavior: "smooth" });
  titleInput.focus();
}

function resetForm() {
  form.reset();
  idInput.value = "";
  statusField.hidden = true;
  formTitle.textContent = "Post a project";
  submitBtn.textContent = "Post project";
  cancelBtn.hidden = true;
  showFormErrors([]);
}


function validateForm(payload) {
  const errors = [];
  if (payload.title.length < 3) errors.push("Title must be at least 3 characters.");
  if (payload.description.length < 10) errors.push("Description must be at least 10 characters.");
  if (!(payload.budget > 0)) errors.push("Budget must be a number greater than 0.");
  return errors;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    title: titleInput.value.trim(),
    description: descInput.value.trim(),
    budget: Number(budgetInput.value),
  };
  if (deadlineInput.value) payload.deadline = deadlineInput.value;

  const editing = Boolean(idInput.value);
  if (editing) payload.status = statusInput.value;

  const errors = validateForm(payload);
  if (errors.length) {
    showFormErrors(errors);
    return;
  }
  showFormErrors([]);

  submitBtn.disabled = true;
  try {
    if (editing) {
      await request(API_URL + "/" + idInput.value, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      showMessage("Project updated.");
    } else {
      await request(API_URL, { method: "POST", body: JSON.stringify(payload) });
      showMessage("Project posted.");
    }
    resetForm();
    await loadProjects();
  } catch (err) {
    showFormErrors(err.details && err.details.length ? err.details : [err.message]);
  } finally {
    submitBtn.disabled = false;
  }
});

cancelBtn.addEventListener("click", resetForm);
statusFilter.addEventListener("change", loadProjects);
refreshBtn.addEventListener("click", loadProjects);


loadProjects();