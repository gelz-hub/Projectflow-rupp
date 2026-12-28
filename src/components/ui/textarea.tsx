import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-input bg-background placeholder:text-foreground/70 selection:bg-accent selection:text-accent-foreground w-full min-w-0 border-3 px-4 text-[17px] outline-none focus-visible:shadow-[0_0_0_3px_#ffffff,0_0_0_6px_#111111] disabled:cursor-not-allowed disabled:border-dashed aria-invalid:border-6 flex field-sizing-content min-h-32 py-3",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
