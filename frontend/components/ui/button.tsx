import * as React from "react"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'preview' | 'action';
  asChild?: boolean;
}

const BUTTON_BASE_STYLE = "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 disabled:pointer-events-none px-4 py-2 select-none cursor-pointer";

const BUTTON_VARIANTS = {
  default: "bg-emerald-600 text-white hover:bg-emerald-700",
  outline: "border border-gray-500 bg-transparent hover:bg-gray-50 text-gray-700",
  secondary: "bg-gray-100 text-gray-900 hover:bg-gray-200",
  ghost: "hover:bg-gray-100 hover:text-gray-900",
  link: "underline-offset-4 hover:underline text-emerald-600",
  preview: "bg-blue-600 text-white hover:bg-blue-700 shadow-lg active:scale-95 transition-all",
  action: "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-lg transition"
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', asChild = false, ...props }, ref) => {
    
    if (asChild && React.isValidElement(props.children)) {
      const child = props.children as any;
      return React.cloneElement(child, {
        className: `${child.props.className || ''} ${BUTTON_BASE_STYLE} ${BUTTON_VARIANTS[variant]} ${className}`,
        ...props,
        children: child.props.children
      } as any);
    }

    const Comp = 'button';

    return (
      <Comp
        className={`${BUTTON_BASE_STYLE} ${BUTTON_VARIANTS[variant]} ${className}`}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
