import * as React from "react";
import { cn } from "@/lib/utils";

const List = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("w-full rounded-md border bg-background divide-y", className)}
      {...props}
    />
  )
);
List.displayName = "List";

const ListItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex items-start justify-between gap-4 px-4 py-3 hover:bg-accent/50 transition-colors",
        className
      )}
      {...props}
    />
  )
);
ListItem.displayName = "ListItem";

const ListSectionHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("px-4 py-2 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  )
);
ListSectionHeader.displayName = "ListSectionHeader";

export { List, ListItem, ListSectionHeader };