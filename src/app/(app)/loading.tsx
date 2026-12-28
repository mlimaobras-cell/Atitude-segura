export default function Carregando() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Carregando…</span>
      <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-200" />
      {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200" />)}
    </div>
  );
}
