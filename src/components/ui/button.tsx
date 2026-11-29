import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-[13px] font-semibold tracking-[0.08em] uppercase transition-all duration-300 disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-forest text-ivory hover:bg-forest-deep",
        outline: "border border-forest text-forest hover:bg-forest hover:text-ivory",
        light: "bg-ivory text-forest hover:bg-white",
        ghostLight: "border border-ivory/70 text-ivory hover:bg-ivory hover:text-forest",
        ghost: "text-forest hover:bg-sage-mist",
        link: "text-forest underline-offset-4 hover:underline px-0 normal-case tracking-normal text-sm",
      },
      size: { sm: "h-9 px-4", md: "h-11 px-6", lg: "h-13 px-8 py-4", icon: "h-10 w-10" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = "Button";
