import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import ErrorAlert from "../components/ui/ErrorAlert.jsx";
import FormField from "../components/ui/FormField.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function SignupPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: "", email: "", password: "", role: "freelancer" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup({ ...values, name: values.name.trim(), email: values.email.trim() });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-6">
      <h1 className="mb-4 text-2xl font-bold">Create an account</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormField id="name" label="Name" autoComplete="name" value={values.name} onChange={handleChange} />
        <FormField id="email" type="email" label="Email" autoComplete="email" value={values.email} onChange={handleChange} />
        <FormField
          id="password"
          type="password"
          label="Password"
          hint="At least 8 characters"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
        />
        <FormField id="role" as="select" label="I want to" value={values.role} onChange={handleChange}>
          <option value="freelancer">Find work (freelancer)</option>
          <option value="client">Hire freelancers (client)</option>
        </FormField>
        <ErrorAlert error={error} />
        <Button type="submit" loading={submitting}>
          Sign up
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-accent-dark">
          Log in
        </Link>
      </p>
    </div>
  );
}