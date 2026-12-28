import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-input bg-background placeholder:text-foreground/70 selection:bg-accent selection:text-accent-foreground w-full min-w-0 border-3 px-4 text-[17px] outline-none focus-visible:shadow-[0_0_0_3px_#ffffff,0_0_0_6px_#111111] disabled:cursor-not-allowed disabled:border-dashed aria-invalid:border-6 flex min-h-[52px] py-2 file:mr-3 file:inline-flex file:border-0 file:bg-transparent file:text-[15px] file:font-bold",
        className
      )}
      {...props}
    />
  )
}

export { Input }
