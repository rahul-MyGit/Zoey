import { cn } from "@/lib/cn";

export function Mark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("font-serif italic", className)}>Z</span>;
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-serif font-medium tracking-[-0.02em] whitespace-nowrap",
        className,
      )}
    >
      <span className="sr-only">Z</span>
      <Mark className="text-accent" />
      oey
    </span>
  );
}
