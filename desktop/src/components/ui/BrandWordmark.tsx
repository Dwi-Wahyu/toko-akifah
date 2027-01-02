import { cn } from "./cn";

export function BrandWordmark({
  size = "md",
  align = "center",
  className,
}: {
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
  className?: string;
}) {
  const titleSize =
    size === "lg"
      ? "text-[26px] leading-none"
      : size === "sm"
        ? "text-[15px] leading-none"
        : "text-[19px] leading-none";

  const codeSize =
    size === "lg"
      ? "text-[13px] px-3 py-[3.5px] mt-1.5 tracking-[0.22em] indent-[0.22em]"
      : size === "sm"
        ? "text-[10px] px-2 py-[2px] mt-[3px] tracking-[0.18em] indent-[0.18em]"
        : "text-[11px] px-2.5 py-[2.5px] mt-1 tracking-[0.2em] indent-[0.2em]";

  return (
    <span
      className={cn(
        "inline-flex flex-col select-none shrink-0",
        align === "center" ? "items-center" : "items-start",
        className
      )}
    >
      <span
        className={cn(
          "font-bold tracking-[0.02em] uppercase whitespace-nowrap",
          titleSize
        )}
      >
        <span className="text-danger">TOKO</span>{" "}
        <span className="text-accent">AKIFAH</span>
      </span>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-[2px] bg-ink text-white font-bold tabular-nums leading-none indent-[0.2em]",
          codeSize
        )}
      >
        477
      </span>
    </span>
  );
}
