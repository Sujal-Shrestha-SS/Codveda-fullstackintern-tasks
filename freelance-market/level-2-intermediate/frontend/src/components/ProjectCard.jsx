import { Link } from "react-router-dom";
import Badge from "./ui/Badge.jsx";
import { formatDate, formatMoney } from "../lib/format.js";

export default function ProjectCard({ project }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 transition hover:border-accent-soft hover:bg-tint/60">
      <div className="flex items-center justify-between gap-2">
        <Badge status={project.status} />
        <span className="font-num text-xs text-muted">{formatDate(project.deadline)}</span>
      </div>

      <h2 className="font-display text-3xl font-extrabold leading-[1.05] tracking-tight">
        <Link to={`/projects/${project._id}`} className="hover:text-accent-dark">
          {project.title}
        </Link>
      </h2>

      <p className="line-clamp-3 flex-1 font-serif text-base italic leading-snug text-muted">
        {project.description}
      </p>

      {project.skills?.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {project.skills.map((skill) => (
            <li key={skill} className="rounded-full bg-tint px-2.5 py-0.5 font-num text-xs text-accent-dark">
              {skill}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-end justify-between gap-2 border-t border-line pt-3">
        <span className="font-num text-2xl font-semibold tracking-tight">{formatMoney(project.budget)}</span>
        {project.client?.name && (
          <span className="font-serif text-sm italic text-muted">by {project.client.name}</span>
        )}
      </div>
    </article>
  );
}