import Spinner from "./Spinner.jsx";

const VARIANTS = {
  primary: "border-transparent bg-accent-soft text-ink hover:bg-accent",
  ghost: "border-line bg-white text-ink hover:border-accent-soft hover:bg-tint",
  danger: "border-red-200 bg-white text-red-700 hover:bg-red-50",
};

export default function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2 font-display text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size="sm" label="Working" />}
      {children}
    </button>
  );
}