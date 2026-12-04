import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Creates a native link to an application route with shared focus styling.
 * @param props - Anchor props and the optional primary navigation treatment.
 * @returns A link supporting keyboard navigation and open-in-new-tab actions.
 */
export const AppLink = ({
  className,
  navigation = false,
  ...props
}: ComponentProps<"a"> & { navigation?: boolean }) => (
  <a
    {...props}
    data-app-link=""
    className={cn(
      "focus-visible:ring-ring inline-flex min-h-8 w-fit items-center justify-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium outline-none focus-visible:ring-2",
      navigation
        ? "text-muted-foreground hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground hover:bg-accent rounded-full border-transparent px-3 transition-colors motion-reduce:transition-none [&_svg]:size-4"
        : "border-input bg-input/30 hover:bg-input/50 hover:border-primary/40 transition-colors motion-reduce:transition-none",
      className,
    )}
  />
);
