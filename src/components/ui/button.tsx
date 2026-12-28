import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap border-3 border-foreground text-[17px] leading-[1.3] font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:border-dashed disabled:bg-background disabled:text-foreground aria-disabled:border-dashed [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-5 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:shadow-[0_0_0_3px_#ffffff,0_0_0_6px_#111111]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-accent hover:text-accent-foreground",
        destructive:
          "bg-background text-foreground hover:bg-primary hover:text-primary-foreground",
        outline:
          "bg-background text-foreground hover:bg-primary hover:text-primary-foreground",
        secondary:
          "bg-background text-foreground hover:bg-primary hover:text-primary-foreground",
        green:
          "bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground",
        ghost:
          "border-transparent bg-transparent text-foreground hover:border-foreground disabled:border-transparent",
        link: "border-0 bg-transparent px-0 font-bold text-foreground underline underline-offset-[3px] hover:decoration-[3px]",
      },
      size: {
        default: "min-h-12 px-5 py-2",
        sm: "min-h-11 px-4 py-1.5 text-[15px] [&_svg:not([class*='size-'])]:size-4",
        lg: "min-h-14 px-7 py-3",
        icon: "min-h-11 min-w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
