// Shows an ApiError (or any Error): the message plus the API's validation details.
export default function ErrorAlert({ error, children }) {
  if (!error && !children) return null;
  const details = (error && error.details) || [];
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <p className="font-display font-bold">{children || error.message}</p>
      {details.length > 0 && (
        <ul className="mt-1 list-disc pl-5 font-serif italic">
          {details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}