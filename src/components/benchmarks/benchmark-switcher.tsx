import { ArrowRightLeft, ChevronDown } from "lucide-react";

import { BenchmarkMark } from "@/components/benchmarks/benchmark-mark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  type BenchmarkId,
  benchmarkIds,
  benchmarkSources,
  getBenchmarkLabel,
} from "@/types-and-constants/benchmark-sources";

/**
 * Controlled benchmark selection.
 * @property value - Currently displayed benchmark.
 * @property onValueChange - Called with a newly chosen benchmark; not called for the current one.
 */
export interface BenchmarkSwitcherProps {
  value: BenchmarkId;
  onValueChange: (id: BenchmarkId) => void;
}

/**
 * Switches between supported benchmarks from a menu styled like the model filter.
 * @param props - Controlled benchmark and change callback.
 * @returns A menu button whose radio items show each benchmark's mark and current version.
 */
export const BenchmarkSwitcher = ({
  value,
  onValueChange,
}: BenchmarkSwitcherProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          aria-label={`Switch benchmark, current: ${benchmarkSources[value].name}`}
          variant="outline"
        />
      }
    >
      <ArrowRightLeft aria-hidden data-icon="inline-start" />
      Switch benchmark
      <ChevronDown aria-hidden data-icon="inline-end" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-72 max-w-(--available-width)">
      <DropdownMenuGroup>
        <DropdownMenuLabel>Benchmarks</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          onValueChange={(id: BenchmarkId) => {
            if (id !== value) onValueChange(id);
          }}
          value={value}
        >
          {benchmarkIds.map((id) => (
            <DropdownMenuRadioItem
              className="gap-2.5 py-1.5"
              key={id}
              value={id}
            >
              <BenchmarkMark className="size-7" id={id} />
              {getBenchmarkLabel(id, undefined, benchmarkSources[id].subset)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);
