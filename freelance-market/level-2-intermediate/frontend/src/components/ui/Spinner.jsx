export default function Spinner({ label = "Loading", size = "md" }) {
  const dims = size === "sm" ? "h-4 w-4 border-2" : "h-9 w-9 border-4";
  return (
    <span role="status" aria-label={label} className="inline-flex">
      <span className={`${dims} animate-spin rounded-full border-sky-100 border-t-accent`} />
    </span>
  );
}