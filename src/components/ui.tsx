import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";

const variants = {
  gold: "bg-gradient-to-b from-[#f3ddb0] to-gold-deep text-navy shadow-[0_10px_30px_rgba(229,194,122,0.28)] hover:shadow-[0_12px_36px_rgba(229,194,122,0.45)]",
  ghost: "border border-gold/40 text-snow hover:bg-white/5",
  quiet: "text-gold underline-offset-4 hover:underline px-0 py-0",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  to?: string;
  href?: string;
  variant?: keyof typeof variants;
  children: ReactNode;
};

export function Button({ to, href, variant = "gold", className = "", children, type = "button", ...props }: ButtonProps) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;
  if (to) return <Link to={to} className={classes}>{children}</Link>;
  if (href) {
    const external = href.startsWith("http");
    return (
      <a href={href} className={classes} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={id} className="grid gap-2 text-sm">
      <span className="font-medium text-snow">{label}</span>
      {children}
      {hint && !error ? <span className="text-ice/80">{hint}</span> : null}
      {error ? (
        <span id={`${id}-error`} className="text-gold" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export const controlClass =
  "w-full rounded-2xl border border-white/15 bg-navy/60 px-4 py-3 text-snow outline-none placeholder:text-ice/40";

export function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded-full border border-gold/40 px-3 py-1 text-xs text-gold">{children}</span>;
}

export function Modal({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-navy/70 p-4 sm:place-items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="glass w-full max-w-md rounded-3xl p-6"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
      >
        <h2 id="dialog-title" className="display text-3xl">
          {title}
        </h2>
        <p className="mt-3 text-ice">{body}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
