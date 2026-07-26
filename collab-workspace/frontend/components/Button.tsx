import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "secondary",
  children,
  className = "",
  ...props
}) => {
  const baseStyle =
    "px-4 py-2 border-2 border-ink-primary font-display font-bold uppercase transition-all duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none disabled:opacity-50 disabled:pointer-events-none";
  
  const variantStyles = {
    primary:
      "bg-accent-primary text-bg-panel hover:-translate-y-0.5 active:translate-y-0 shadow-[2px_2px_0px_0px_var(--color-ink-primary)] hover:shadow-[4px_4px_0px_0px_var(--color-ink-primary)] active:shadow-[1px_1px_0px_0px_var(--color-ink-primary)]",
    secondary:
      "bg-bg-panel text-ink-primary hover:-translate-y-0.5 active:translate-y-0 shadow-[2px_2px_0px_0px_var(--color-ink-primary)] hover:shadow-[4px_4px_0px_0px_var(--color-ink-primary)] active:shadow-[1px_1px_0px_0px_var(--color-ink-primary)]",
    danger:
      "bg-accent-danger text-bg-panel hover:-translate-y-0.5 active:translate-y-0 shadow-[2px_2px_0px_0px_var(--color-ink-primary)] hover:shadow-[4px_4px_0px_0px_var(--color-ink-primary)] active:shadow-[1px_1px_0px_0px_var(--color-ink-primary)]",
  };

  return (
    <button
      className={`${baseStyle} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
