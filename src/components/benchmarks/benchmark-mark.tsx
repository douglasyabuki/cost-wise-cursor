import { LogoMark } from "@/components/logo-mark";
import { cn } from "@/lib/utils";
import {
  type BenchmarkId,
  benchmarkSources,
} from "@/types-and-constants/benchmark-sources";

/**
 * Renders the publisher mark beside a visible benchmark name.
 * @param props - Source whose decorative mark to display and optional size classes (default `size-8`).
 * @returns An icon hidden from assistive technology.
 */
export const BenchmarkMark = ({
  id,
  className,
}: {
  id: BenchmarkId;
  className?: string;
}) => {
  const Mark = benchmarkSources[id].mark;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-muted grid size-8 shrink-0 place-items-center rounded-md",
        className,
      )}
    >
      {typeof Mark === "string" ? (
        <LogoMark alt="" className="size-5 object-contain" name={Mark} />
      ) : (
        <Mark className="size-4" />
      )}
    </span>
  );
};
