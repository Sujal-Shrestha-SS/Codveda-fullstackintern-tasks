import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProposalSection from "../components/ProposalSection.jsx";
import Badge from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import ErrorAlert from "../components/ui/ErrorAlert.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../lib/api.js";
import { formatDate, formatMoney } from "../lib/format.js";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, loading, error } = useFetch(`/projects/${id}`);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading project" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorAlert error={error} />
        <Link to="/" className="text-sm font-medium text-accent-dark">
          Back to projects
        </Link>
      </div>
    );
  }

  const project = data.data;
  const canManage = user && (user.role === "admin" || project.client?._id === user.id);

  async function handleDelete() {
    if (!window.confirm(`Delete "${project.title}"? This also removes its proposals.`)) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api(`/projects/${project._id}`, { method: "DELETE" });
      navigate("/");
    } catch (err) {
      setDeleteError(err);
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/" className="text-sm font-medium text-accent-dark">
        &larr; All projects
      </Link>

      <article className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{project.title}</h1>
          <Badge status={project.status} />
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span className="font-num text-3xl font-semibold tracking-tight">{formatMoney(project.budget)}</span>
          <span className="font-num text-sm text-muted">{formatDate(project.deadline)}</span>
          {project.client?.name && <span className="font-serif italic text-muted">Posted by {project.client.name}</span>}
        </div>

        <p className="whitespace-pre-line font-serif text-lg italic">{project.description}</p>

        {project.skills?.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {project.skills.map((skill) => (
              <li key={skill} className="rounded-full bg-tint px-2.5 py-0.5 font-num text-xs text-accent-dark">
                {skill}
              </li>
            ))}
          </ul>
        )}

        {canManage && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Link
              to={`/projects/${project._id}/edit`}
              className="rounded-full border border-line bg-white px-5 py-2 font-display text-sm font-bold transition hover:border-accent-soft hover:bg-tint"
            >
              Edit
            </Link>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete
            </Button>
          </div>
        )}
        <ErrorAlert error={deleteError} />
      </article>

      <ProposalSection project={project} />
    </div>
  );
}