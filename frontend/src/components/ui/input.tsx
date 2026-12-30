import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-[#34445F] bg-[#151F35] px-2.5 py-1 text-base text-[#FFFFFF] caret-[#FFFFFF] transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#FFFFFF] placeholder:text-[#A7B4CA] focus-visible:border-[#4338CA] focus-visible:ring-3 focus-visible:ring-[#4338CA]/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[#1E2B4A] disabled:text-[#A7B4CA] disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
