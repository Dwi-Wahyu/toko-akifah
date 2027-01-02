import { cn } from "./cn";

export function BrandWordmark({
  size = "md",
  align = "center",
  tone = "default",
  className,
}: {
  size?: "sm" | "md" | "lg";
  align?: "left" | "center";
  tone?: "default" | "onRed";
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
      ? "text-[14px] mt-1 tracking-[0.22em]"
      : size === "sm"
        ? "text-[11px] mt-[2px] tracking-[0.18em]"
        : "text-[12px] mt-0.5 tracking-[0.2em]";

  if (tone === "onRed") {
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
            "font-bold tracking-[0.04em] uppercase whitespace-nowrap text-white",
            titleSize
          )}
        >
          AKIFAH MART
        </span>
        <span
          className={cn(
            "inline-flex items-center justify-center font-bold tabular-nums leading-none text-white/95",
            size === "lg"
              ? "text-[16px] mt-1.5 tracking-[0.26em] indent-[0.26em]"
              : size === "sm"
                ? "text-[11px] mt-[2px] tracking-[0.2em] indent-[0.2em]"
                : "text-[13px] mt-1 tracking-[0.22em] indent-[0.22em]"
          )}
        >
          477
        </span>
      </span>
    );
  }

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
          "font-bold tracking-[0.02em] uppercase whitespace-nowrap text-danger",
          titleSize
        )}
      >
        AKIFAH MART
      </span>
      <span
        className={cn(
          "inline-flex items-center justify-center text-accent font-bold tabular-nums leading-none",
          codeSize
        )}
      >
        477
      </span>
    </span>
  );
}
