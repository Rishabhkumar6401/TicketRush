import { cx } from "@/lib/cx";

const inputClasses = cx(
  "w-full rounded-md border border-line bg-card px-3.5 text-ink placeholder:text-faint",
  "outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10",
);

// A labelled input with an optional hint or error below it.
export function Field({ label, hint, error, children, className }) {
  return (
    <label className={cx("block", className)}>
      {label && <span className="label mb-1.5 block text-muted">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs text-stop">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-xs text-muted">{hint}</span>
      )}
    </label>
  );
}

export function Input({ className, ...props }) {
  return <input className={cx(inputClasses, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cx(inputClasses, "min-h-28 resize-y py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx(inputClasses, "h-11 cursor-pointer", className)} {...props}>
      {children}
    </select>
  );
}
