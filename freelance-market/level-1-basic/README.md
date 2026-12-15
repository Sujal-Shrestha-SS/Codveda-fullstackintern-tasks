# Level 1 (Basic): Freelance Marketplace

Part of the **Codveda Technology Full-Stack Development Internship**.
This folder contains all Level 1 work for the Freelance Marketplace project, a platform where clients post projects, freelancers send proposals, and hired freelancers chat with clients in real time.

## Level 1 Tasks

| Task | Description | Status |
|------|-------------|--------|
| Task 1 | Setup Development Environment | Done |
| Task 2 | Build a Simple REST API | In progress |
| Task 3 | Frontend with HTML, CSS, and JavaScript | Pending |

---

## Task 1: Setup Development Environment

### Objective
Set up a complete full-stack development environment with Node.js, npm/yarn, VS Code, Git, and a database, and get comfortable with basic terminal commands.

### 1. Node.js and npm/yarn

| Tool | Version |
|------|---------|
| Node.js | `26.13.0` |
| npm | `11.20.0` |


Verified with:
```bash
node -v
npm -v

```

### 2. Code Editor: Visual Studio Code

Extensions installed:
- **Thunder Client**: API testing (used in Task 2)
- **ESLint**: linting
- **Prettier**: code formatting


### 3. Version Control: Git and GitHub

Git configured with:
```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Repository created and linked:
```bash
git init
git branch -M main
git remote add origin https://github.com/Sujal-Shrestha-SS/Codveda-fullstackintern-tasks.git
```

**Basic Git commands practiced:**

| Command | Purpose |
|---------|---------|
| `git status` | Show changed and untracked files |
| `git add .` | Stage changes |
| `git commit -m "message"` | Save a snapshot of staged changes |
| `git push` | Upload commits to GitHub |
| `git pull` | Download and merge remote changes |
| `git log --oneline` | View compact commit history |
| `git checkout -b <branch>` | Create and switch to a new branch |





### 4. Basic Terminal Commands

| Command | Purpose |
|---------|---------|
| `pwd` | Print the current directory |
| `ls` / `dir` | List files and folders |
| `cd <folder>` | Change directory |
| `mkdir <name>` | Create a directory |
| `touch <file>` | Create an empty file |
| `cp` / `mv` | Copy / move or rename files |
| `rm -r <folder>` | Remove a folder and its contents |
| `cat <file>` | Print a file's contents |
| `clear` | Clear the terminal |
| `curl <url>` | Make a quick HTTP request |

### 5. Project Structure

```
freelance-marketplace/
├── level-1-basic/
│   ├── backend/
│   ├── frontend/
│   └── README.md
├── level-2-intermediate/
├── level-3-advanced/
├── .gitignore
└── README.md
```

The `.gitignore` excludes `node_modules/` and `.env` so dependencies and secrets stay out of version control.

### Result

The development environment is fully configured: Node.js and npm are installed, VS Code is set up with the required extensions, Git is linked to a GitHub repository with the first commit pushed, MongoDB is running locally, and the project is organized into one folder per level.

---

## Task 2: Build a Simple REST API

### Objective
Build a REST API with Node.js and Express that supports full CRUD operations on a resource (**Projects**), tested with Thunder Client, with proper error handling and HTTP status codes.

### Tech Stack
- **Node.js** and **Express** for the server
- **CORS** to allow the frontend (Task 3) to call the API from another origin
- **dotenv** for environment configuration
- **nodemon** for auto-reload during development

> Data is stored **in memory** for Level 1 so the focus stays on routing and HTTP behavior. In Level 2 this layer is replaced with Mongoose models backed by MongoDB Atlas.

### Folder Structure

```
level-1-basic/backend/
├── src/
│   ├── server.js                      # App setup, middleware, route mounting
│   ├── routes/
│   │   └── projects.js                # Route definitions
│   ├── controllers/
│   │   └── projectController.js       # CRUD logic and validation
│   └── middleware/
│       └── errorHandler.js            # 404 and central error handling
├── package.json
├── .env.example
└── .gitignore
```

### Getting Started

```bash
cd level-1-basic/backend
npm install
cp .env.example .env
npm run dev
```

The API runs at `http://localhost:5000`.

### Project Resource

| Field | Type | Rules |
|-------|------|-------|
| `id` | Number | Auto-generated |
| `title` | String | Required, at least 3 characters |
| `description` | String | Required, at least 10 characters |
| `budget` | Number | Required, greater than 0 |
| `deadline` | Date string | Optional, must be a valid date |
| `status` | String | `open` (default), `in_progress`, `completed`, `cancelled` |

### API Endpoints

| Method | Endpoint | Description | Success | Errors |
|--------|----------|-------------|---------|--------|
| GET | `/api/health` | Server health check | 200 | |
| GET | `/api/projects` | List all projects (optional `?status=open`) | 200 | |
| GET | `/api/projects/:id` | Get one project | 200 | 404 |
| POST | `/api/projects` | Create a project | 201 | 400 |
| PUT | `/api/projects/:id` | Update a project (partial updates allowed) | 200 | 400, 404 |
| DELETE | `/api/projects/:id` | Delete a project | 200 | 404 |

### Example Requests

**Create a project**
```http
POST /api/projects
Content-Type: application/json

{
  "title": "Logo design",
  "description": "Design a modern logo for a cafe",
  "budget": 120
}
```

Response `201 Created`:
```json
{
  "data": {
    "id": 3,
    "title": "Logo design",
    "description": "Design a modern logo for a cafe",
    "budget": 120,
    "deadline": null,
    "status": "open"
  }
}
```

**Validation error**
```http
POST /api/projects
Content-Type: application/json

{ "title": "x" }
```

Response `400 Bad Request`:
```json
{
  "error": "Validation failed",
  "details": [
    "title is required and must be at least 3 characters",
    "description is required and must be at least 10 characters",
    "budget is required and must be a positive number"
  ]
}
```

**Not found**
```http
GET /api/projects/99
```

Response `404 Not Found`:
```json
{ "error": "Project with id 99 not found" }
```

### Error Handling

| Situation | Status | Response |
|-----------|--------|----------|
| Invalid or missing fields | 400 | `Validation failed` with a `details` list |
| Malformed JSON body | 400 | `Invalid JSON in request body` |
| Project id not found | 404 | `Project with id <id> not found` |
| Unknown route | 404 | `Route not found: <METHOD> <url>` |
| Unexpected server error | 500 | Error message (stack trace only outside production) |

All errors flow through a single central error handler in `middleware/errorHandler.js`.

### Testing with Thunder Client

| # | Request | Expected |
|---|---------|----------|
| 1 | `GET /api/projects` | 200, two seeded projects |
| 2 | `POST /api/projects` with a valid body | 201, new project returned |
| 3 | `POST /api/projects` with `{"title":"x"}` | 400, validation details |
| 4 | `PUT /api/projects/1` with `{"status":"in_progress"}` | 200, updated project |
| 5 | `PUT /api/projects/1` with `{"status":"nope"}` | 400, invalid status |
| 6 | `GET /api/projects/99` | 404 |
| 7 | `DELETE /api/projects/2` | 200, deleted project returned |



### What I Learned
- Structuring an Express app into routes, controllers, and middleware
- Designing REST endpoints and choosing correct HTTP status codes
- Validating request data and returning clear error messages
- Centralizing error handling with Express middleware
- Testing APIs with Thunder Client

### Result

A working REST API with full CRUD for Projects, input validation, consistent JSON responses, and centralized error handling, ready to be consumed by the frontend in Task 3.

---

## Task 3: Frontend with HTML, CSS, and JavaScript

### Objective
Build a responsive frontend with plain HTML, CSS, and vanilla JavaScript that consumes the Task 2 REST API: fetching data with the Fetch API, displaying it dynamically, and supporting create, edit, and delete.

### Tech Stack
- **HTML5** for semantic page structure
- **CSS3** with custom properties, Grid, and Flexbox
- **Vanilla JavaScript (ES6+)** with the **Fetch API** and no frameworks or libraries

### Folder Structure

```
level-1-basic/frontend/
├── index.html      # Page layout: header, hero, project grid, form, footer
├── styles.css      # Styling and responsive rules
└── app.js          # API calls, rendering, form handling
```

### Getting Started

1. Start the backend:
   ```bash
   cd level-1-basic/backend
   npm run dev
   ```
2. Serve the frontend using either option:
   - **VS Code Live Server:** right-click `index.html` and choose *Open with Live Server*
   - **Terminal:** `npx serve level-1-basic/frontend`
3. Open the page in your browser.

The API address is set by the `API_URL` constant at the top of `app.js`:
```js
const API_URL = "http://localhost:5000/api/projects";
```

### Features

| Feature | Description |
|---------|-------------|
| **List projects** | Fetches all projects from the API and shows them as cards |
| **Filter by status** | Dropdown that calls `GET /api/projects?status=...` |
| **Post a project** | Form that sends `POST /api/projects` |
| **Edit a project** | The same form switches to edit mode and sends `PUT /api/projects/:id`, including status changes |
| **Delete a project** | Confirmation prompt, then `DELETE /api/projects/:id` |
| **Refresh** | Reloads the list from the API |
| **Feedback messages** | Success and error banners after every action |

### How It Works

| Objective | Implementation |
|-----------|----------------|
| **Static website layout** | `index.html` defines a header, hero section, project grid, form card, and footer using semantic elements |
| **Fetch API data** | A single `request()` helper wraps `fetch`, parses JSON, and turns failed responses into errors carrying the server's message and validation details |
| **Display data dynamically** | `renderProjects()` builds a card for each project from the API response |
| **CSS styling and responsiveness** | CSS variables for theming, an auto-fit card grid, and a mobile layout under 600px |

### API Mapping

| User action | Request |
|-------------|---------|
| Page loads or filter changes | `GET /api/projects` or `GET /api/projects?status=open` |
| Submit the form in post mode | `POST /api/projects` |
| Submit the form in edit mode | `PUT /api/projects/:id` |
| Click Delete | `DELETE /api/projects/:id` |

### UI States Handled

| State | What the user sees |
|-------|--------------------|
| Loading | A spinner with "Loading projects..." |
| Empty list | "No projects found. Post the first one below." |
| Server unreachable | A clear message that the backend isn't running |
| Validation problems | A list of errors above the form buttons (checked in the browser first, then by the server) |
| Action succeeded or failed | A banner that disappears after a few seconds |

### Security Note

Project data is rendered with `textContent` instead of `innerHTML`, so user-entered text such as `<img onerror=...>` is displayed as plain text and never executed as HTML.

### Testing

Checked manually against the running API:

| # | Scenario | Result |
|---|----------|--------|
| 1 | Page load | Seeded projects appear as cards |
| 2 | Post a valid project | Card appears and a success banner shows |
| 3 | Submit invalid data | Errors are listed and nothing is sent |
| 4 | Click Edit | Form is pre-filled and switches to edit mode |
| 5 | Save changes | Card and status badge update |
| 6 | Filter by status | Only matching projects are shown |
| 7 | Delete a project | Card is removed after confirmation |
| 8 | Stop the backend and refresh | A readable connection error is shown |



### What I Learned
- Calling a REST API from the browser with `fetch`, `async/await`, and error handling
- Building and updating the DOM dynamically from JSON data
- Reusing one form for both create and edit workflows
- Writing responsive layouts with CSS Grid and media queries
- Preventing HTML injection by rendering text safely
- Handling CORS between a frontend and a separate backend

### Result

A responsive, working frontend that lists, creates, edits, filters, and deletes projects through the REST API, with loading, empty, and error states handled. This completes the Level 1 loop of backend API plus frontend, and it becomes the foundation for the React frontend in Level 2.