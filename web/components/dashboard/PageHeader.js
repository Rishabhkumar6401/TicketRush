export function PageHeader({ eyebrow, title, actions, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
      <div className="min-w-0">
        {eyebrow && <p className="label text-muted">{eyebrow}</p>}
        <h1 className="poster mt-2 text-6xl sm:text-7xl">{title}</h1>
        {children}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
