// A labelled input, textarea, or select. Pass as="textarea" or as="select" to change the element.
export default function FormField({ label, id, as: Tag = "input", hint, ...props }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-display text-xs font-bold uppercase tracking-wider">
        {label}
      </label>
      <Tag
        id={id}
        name={id}
        className="rounded-xl border border-line bg-white px-3.5 py-2.5 font-serif text-base focus:border-accent focus:outline-none focus:ring-4 focus:ring-sky-100"
        {...props}
      />
      {hint && <p className="font-num text-xs text-muted">{hint}</p>}
    </div>
  );
}