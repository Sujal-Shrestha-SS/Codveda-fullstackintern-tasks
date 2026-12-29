import { Link, useNavigate, useParams } from "react-router-dom";
import ProjectForm from "../components/ProjectForm.jsx";
import ErrorAlert from "../components/ui/ErrorAlert.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../lib/api.js";

export default function EditProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error } = useFetch(`/projects/${id}`);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading project" />
      </div>
    );
  }
  if (error) return <ErrorAlert error={error} />;

  const project = data.data;
  const canManage = user.role === "admin" || project.client?._id === user.id;
  if (!canManage) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorAlert>You can only edit your own projects.</ErrorAlert>
        <Link to={`/projects/${id}`} className="text-sm font-medium text-accent-dark">
          Back to project
        </Link>
      </div>
    );
  }

  async function handleSubmit(payload) {
    await api(`/projects/${id}`, { method: "PUT", body: payload });
    navigate(`/projects/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold">Edit project</h1>
      <ProjectForm initial={project} onSubmit={handleSubmit} submitLabel="Save changes" showStatus />
    </div>
  );
}