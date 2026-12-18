import { cx } from "@/lib/cx";

export function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cx("rounded-lg border border-dashed border-ink/30 bg-card px-6 py-14 text-center", className)}>
      {Icon && (
        <div className="mx-auto mb-5 grid size-12 place-items-center rounded-md bg-ink text-white">
          <Icon className="size-5" />
        </div>
      )}
      <h3 className="poster text-3xl">{title}</h3>
      {text && <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
