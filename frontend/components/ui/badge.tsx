import * as React from "react"

const variants = {
  default: "border-transparent bg-emerald-600 text-white hover:bg-emerald-700",
  secondary: "border-transparent bg-gray-100 text-gray-800 hover:bg-gray-200",
  outline: "text-gray-800 border-gray-300",
  destructive: "border-transparent bg-red-500 text-white hover:bg-red-600",
  success: "bg-emerald-100 text-emerald-700 border-emerald-200",
  warning: "bg-amber-100 text-amber-700 border-amber-200",
  info: "bg-blue-100 text-blue-700 border-blue-200",
} as const;

export type BadgeVariant = keyof typeof variants;

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant;
}

export function Badge({ className = '', variant = 'default', ...props }: BadgeProps) {
  const baseStyle = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div className={`${baseStyle} ${variants[variant]} ${className}`} {...props} />
  )
}
