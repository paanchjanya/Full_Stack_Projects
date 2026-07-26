import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent-primary text-white border-ink-primary",
  secondary: "bg-bg-panel text-ink-primary border-ink-primary",
  danger: "bg-accent-danger text-white border-ink-primary",
};

export function Button({
  variant = "secondary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        "border-2 px-4 py-2 font-medium shadow-brutalSm brutal-transition",
        "transition-[transform,box-shadow,background-color,color]",
        "hover:-translate-y-0.5 hover:shadow-brutalMd",
        "active:translate-y-0 active:shadow-[1px_1px_0_#0B1F1A]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary",
        variants[variant],
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
