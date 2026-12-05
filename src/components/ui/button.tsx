import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-bold transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-[#f3f5fa]/50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#f3f5fa] text-[#070a12] hover:bg-white shadow-none",
        glass:
          "bg-[#f3f5fa]/8 border border-[#f3f5fa]/22 text-[#f3f5fa] backdrop-blur-md hover:bg-[#f3f5fa]/16 hover:border-[#f3f5fa]/40",
        outline:
          "border border-[#f3f5fa]/22 bg-transparent text-[#f3f5fa] hover:border-[#f3f5fa]/60 hover:bg-[#f3f5fa]/8",
        ghost:
          "bg-transparent text-[#f3f5fa] hover:bg-[#f3f5fa]/10",
      },
      size: {
        default: "h-11 px-6",
        sm: "h-9 px-4 text-xs",
        lg: "h-14 px-7 text-[15px]",
        icon: "size-[38px] rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
