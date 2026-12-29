import { useNavigate } from "react-router-dom";
import ProjectForm from "../components/ProjectForm.jsx";
import { api } from "../lib/api.js";

export default function NewProjectPage() {
  const navigate = useNavigate();

  async function handleSubmit(payload) {
    const result = await api("/projects", { method: "POST", body: payload });
    navigate(`/projects/${result.data._id}`);
  }

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold">Post a project</h1>
      <ProjectForm onSubmit={handleSubmit} submitLabel="Post project" />
    </div>
  );
}