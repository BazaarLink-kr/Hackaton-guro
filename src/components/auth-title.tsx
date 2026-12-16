export function AuthTitle({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-5 break-keep">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {desc && <p className="mt-1 text-sm text-zinc-500">{desc}</p>}
    </div>
  );
}
