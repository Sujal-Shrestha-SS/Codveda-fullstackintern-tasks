import { useState } from "react";
import Button from "./ui/Button.jsx";
import ErrorAlert from "./ui/ErrorAlert.jsx";
import FormField from "./ui/FormField.jsx";
import { STATUS_LABELS, toDateInput } from "../lib/format.js";

// Used for both creating and editing a project.
// onSubmit receives the cleaned payload and should throw if the API call fails.
export default function ProjectForm({ initial = {}, onSubmit, submitLabel, showStatus = false }) {
  const [values, setValues] = useState({
    title: initial.title || "",
    description: initial.description || "",
    budget: initial.budget ?? "",
    deadline: toDateInput(initial.deadline),
    skills: (initial.skills || []).join(", "),
    status: initial.status || "open",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      budget: Number(values.budget),
      skills: values.skills.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (values.deadline) payload.deadline = values.deadline;
    else if (initial._id) payload.deadline = null; // allow clearing a deadline when editing
    if (showStatus) payload.status = values.status;

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormField id="title" label="Title" value={values.title} onChange={handleChange} placeholder="e.g. Build a landing page" />
      <FormField
        id="description"
        as="textarea"
        rows={5}
        label="Description"
        value={values.description}
        onChange={handleChange}
        placeholder="Describe what you need (at least 10 characters)"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="budget" type="number" min="1" label="Budget (USD)" value={values.budget} onChange={handleChange} />
        <FormField id="deadline" type="date" label="Deadline (optional)" value={values.deadline} onChange={handleChange} />
      </div>
      <FormField
        id="skills"
        label="Skills"
        hint="Separate skills with commas, e.g. react, node.js"
        value={values.skills}
        onChange={handleChange}
      />
      {showStatus && (
        <FormField id="status" as="select" label="Status" value={values.status} onChange={handleChange}>
          {["open", "in_progress", "completed", "cancelled"].map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </FormField>
      )}

      <ErrorAlert error={error} />
      <Button type="submit" loading={submitting} className="self-start">
        {submitLabel}
      </Button>
    </form>
  );
}