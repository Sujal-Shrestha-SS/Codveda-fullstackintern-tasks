
let projects = [
  {
    id: 1,
    title: "Build a landing page",
    description: "Responsive landing page for a fitness studio.",
    budget: 300,
    deadline: "2027-01-15",
    status: "open",
  },
  {
    id: 2,
    title: "REST API for a bookstore",
    description: "Node and Express API with CRUD for books and authors.",
    budget: 800,
    deadline: "2027-02-01",
    status: "open",
  },
];
let nextId = 3;

const VALID_STATUSES = ["open", "in_progress", "completed", "cancelled"];


function validate(body, { partial = false } = {}) {
  const errors = [];
  const { title, description, budget, deadline, status } = body;

  if (!partial || title !== undefined) {
    if (typeof title !== "string" || title.trim().length < 3) {
      errors.push("title is required and must be at least 3 characters");
    }
  }
  if (!partial || description !== undefined) {
    if (typeof description !== "string" || description.trim().length < 10) {
      errors.push("description is required and must be at least 10 characters");
    }
  }
  if (!partial || budget !== undefined) {
    if (typeof budget !== "number" || !(budget > 0)) {
      errors.push("budget is required and must be a positive number");
    }
  }
  if (deadline !== undefined && Number.isNaN(Date.parse(deadline))) {
    errors.push("deadline must be a valid date");
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}`);
  }
  return errors;
}

function throwValidation(res, errors) {
  res.status(400);
  const err = new Error("Validation failed");
  err.details = errors;
  throw err;
}

function findIndexOr404(req, res) {
  const id = Number(req.params.id);
  const index = projects.findIndex((p) => p.id === id);
  if (Number.isNaN(id) || index === -1) {
    res.status(404);
    throw new Error(`Project with id ${req.params.id} not found`);
  }
  return index;
}

// GET /api/projects?status=open
exports.getProjects = (req, res) => {
  const { status } = req.query;
  const result = status ? projects.filter((p) => p.status === status) : projects;
  res.status(200).json({ count: result.length, data: result });
};

// GET /api/projects/:id
exports.getProjectById = (req, res) => {
  const index = findIndexOr404(req, res);
  res.status(200).json({ data: projects[index] });
};

// POST /api/projects
exports.createProject = (req, res) => {
  const errors = validate(req.body || {});
  if (errors.length) throwValidation(res, errors);

  const { title, description, budget, deadline } = req.body;
  const project = {
    id: nextId++,
    title: title.trim(),
    description: description.trim(),
    budget,
    deadline: deadline || null,
    status: "open",
  };
  projects.push(project);
  res.status(201).json({ data: project });
};

// PUT /api/projects/:id
exports.updateProject = (req, res) => {
  const index = findIndexOr404(req, res);
  const errors = validate(req.body || {}, { partial: true });
  if (errors.length) throwValidation(res, errors);

  const { title, description, budget, deadline, status } = req.body;
  const updates = { title, description, budget, deadline, status };
  Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);

  projects[index] = { ...projects[index], ...updates };
  res.status(200).json({ data: projects[index] });
};

// DELETE /api/projects/:id
exports.deleteProject = (req, res) => {
  const index = findIndexOr404(req, res);
  const [removed] = projects.splice(index, 1);
  res.status(200).json({ message: "Project deleted", data: removed });
};