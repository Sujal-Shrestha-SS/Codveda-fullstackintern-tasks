import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import useFetch from "../hooks/useFetch.js";
import { api } from "../lib/api.js";
import { formatMoney } from "../lib/format.js";
import Badge from "./ui/Badge.jsx";
import Button from "./ui/Button.jsx";
import ErrorAlert from "./ui/ErrorAlert.jsx";
import FormField from "./ui/FormField.jsx";
import Spinner from "./ui/Spinner.jsx";

function ProposalForm({ projectId, onCreated }) {
  const [bidAmount, setBidAmount] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api(`/projects/${projectId}/proposals`, {
        method: "POST",
        body: { bidAmount: Number(bidAmount), coverNote: coverNote.trim() },
      });
      onCreated();
    } catch (err) {
      if (err.status === 409 && /duplicate/i.test(err.message)) {
        err.message = "You have already sent a proposal for this project.";
      }
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <FormField id="bidAmount" type="number" min="1" label="Your bid (USD)" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} />
      <FormField
        id="coverNote"
        as="textarea"
        rows={4}
        label="Cover note"
        value={coverNote}
        onChange={(e) => setCoverNote(e.target.value)}
        placeholder="Why are you a good fit? (at least 10 characters)"
      />
      <ErrorAlert error={error} />
      <Button type="submit" loading={submitting} className="self-start">
        Send proposal
      </Button>
    </form>
  );
}

// Owners and admins see every proposal; a freelancer sees (and can send) their own.
export default function ProposalSection({ project }) {
  const { user } = useAuth();
  const isOwner = Boolean(user) && project.client?._id === user.id;
  const isAdmin = user?.role === "admin";
  const isFreelancer = user?.role === "freelancer";
  const canView = isOwner || isAdmin || isFreelancer;

  const { data, loading, error, refetch } = useFetch(canView ? `/projects/${project._id}/proposals` : null);

  if (!user) {
    return (
      <section className="rounded-2xl border border-line bg-white p-5">
        <p className="text-sm text-muted">
          <Link to="/login" className="font-medium text-accent-dark">
            Log in
          </Link>{" "}
          as a freelancer to send a proposal.
        </p>
      </section>
    );
  }
  if (!canView) return null;

  const proposals = data?.data || [];
  const canSend = isFreelancer && project.status === "open" && !loading && !error && proposals.length === 0;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <h2 className="text-lg font-semibold">
        {isFreelancer ? "Your proposal" : `Proposals${loading ? "" : ` (${proposals.length})`}`}
      </h2>

      {loading && <Spinner label="Loading proposals" />}
      <ErrorAlert error={error} />

      {!loading && !error && proposals.length === 0 && !canSend && (
        <p className="text-sm text-muted">No proposals yet.</p>
      )}

      <ul className="flex flex-col gap-3">
        {proposals.map((p) => (
          <li key={p._id} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{p.freelancer?.name || "Freelancer"}</span>
              <span className="flex items-center gap-2">
                <span className="font-num font-semibold">{formatMoney(p.bidAmount)}</span>
                <Badge status={p.status} />
              </span>
            </div>
            <p className="mt-2 font-serif italic text-muted">{p.coverNote}</p>
          </li>
        ))}
      </ul>

      {canSend && <ProposalForm projectId={project._id} onCreated={refetch} />}
    </section>
  );
}