export function Flash({ sp }: { sp: { ok?: string; error?: string } }) {
  if (sp.error) return <div className="flash error">{sp.error}</div>;
  if (sp.ok) return <div className="flash ok">{sp.ok}</div>;
  return null;
}
