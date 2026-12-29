import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Pagination from "../components/Pagination.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import Button from "../components/ui/Button.jsx";
import ErrorAlert from "../components/ui/ErrorAlert.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import useFetch from "../hooks/useFetch.js";

const selectClass =
  "rounded-full border border-line bg-white px-4 py-2 font-num text-sm focus:border-accent focus:outline-none focus:ring-4 focus:ring-sky-100";

export default function ProjectsPage() {
  // Filters live in the URL so a filtered view can be bookmarked or shared.
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const status = params.get("status") || "";
  const sort = params.get("sort") || "";
  const page = Number(params.get("page")) || 1;

  const [search, setSearch] = useState(q);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (sort) p.set("sort", sort);
    p.set("page", page);
    p.set("limit", 9);
    return p.toString();
  }, [q, status, sort, page]);

  const { data, loading, error, refetch } = useFetch(`/projects?${query}`);

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!("page" in changes)) next.delete("page"); // any filter change goes back to page 1
    setParams(next);
  }

  const projects = data?.data || [];
  const pagination = data?.pagination;

  return (
    <div className="flex flex-col gap-8">
      {/* Hero: the two words stack so the title can be huge and fill roughly 40% of the screen height */}
      <section className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1
          className="font-extrabold leading-[0.85] tracking-tighter"
          style={{ fontSize: "clamp(3rem, min(19vh, 17vw), 12rem)" }}
        >
          <span className="block">Freelance</span> <span className="block text-accent">Market</span>
        </h1>
        <p className="max-w-2xl font-serif text-xl italic text-muted sm:text-2xl">
          Post the work. Find the talent. Get it done.
        </p>
      </section>

      <form
        role="search"
        className="mx-auto flex w-full max-w-4xl rounded-full border border-line bg-white p-1.5 focus-within:border-accent focus-within:ring-4 focus-within:ring-sky-100"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: search.trim() });
        }}
      >
        <input
          type="search"
          aria-label="Search projects"
          placeholder="Search for a project, a skill, an idea..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1 bg-transparent px-5 py-3 font-serif text-lg italic placeholder:text-muted/70 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-accent-soft px-6 font-display font-bold text-ink transition hover:bg-accent sm:px-10"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-num text-xs uppercase tracking-wider text-muted">
          {pagination ? `${pagination.total} project${pagination.total === 1 ? "" : "s"} found` : "\u00A0"}
        </p>
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => update({ status: e.target.value })}
            className={selectClass}
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            aria-label="Sort projects"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            className={selectClass}
          >
            <option value="">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="budget_desc">Budget: high to low</option>
            <option value="budget_asc">Budget: low to high</option>
          </select>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading projects" />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-start gap-3">
          <ErrorAlert error={error} />
          <Button variant="ghost" onClick={refetch}>
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && projects.length === 0 && (
        <p className="py-12 text-center font-serif text-xl italic text-muted">No projects match your search.</p>
      )}

      {!loading && !error && projects.length > 0 && (
        <>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={(p) => update({ page: String(p) })} />
        </>
      )}
    </div>
  );
}