import { ChevronDown, ListFilter, SearchIcon, X } from "lucide-react";
import { type ReactElement, useId, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

/**
 * A prepared configuration with a stable ID, effort label, and benchmark-specific tooltip.
 *
 * @property config - Stable configuration identifier.
 * @property effort - Full reasoning-effort label. Common levels are shortened visually.
 * @property harness - Optional harness name for distinguishing otherwise identical labels.
 * @property title - Tooltip text for the configuration option.
 */
export interface ModelConfigurationOption {
  config: string;
  effort: string;
  harness?: string | null;
  title: string;
}

/**
 * A model and its ordered configuration options.
 *
 * @property model - Model identifier shown in the filter.
 * @property rows - Configuration options in reasoning-effort order.
 */
export interface ModelConfigurationGroup {
  model: string;
  rows: readonly ModelConfigurationOption[];
}

/** Shareable starting selection for the configuration filter. */
export type ModelConfigurationPreset = "all" | "grok-build";

/**
 * Prepared model groups and controlled configuration selection with presets.
 * All selection values and callbacks are required; search and menu state are local.
 *
 * @property preset - Shareable preset the current selection starts from.
 * @property modified - Whether manual edits diverge from the preset; the trigger then reads "Custom selection".
 * @property grokBuildCount - Configurations matched to the Grok Build catalog; the preset is disabled at zero.
 * @property hiddenConfigIds - Configuration ids hidden by the efficiency view.
 * @property models - Prepared model groups and configuration options.
 * @property selectedConfigs - Configuration ids currently selected by the user.
 * @property totalCount - Total number of available configurations.
 * @property onPresetChange - Applies a preset and discards manual edits.
 * @property onToggleModel - Toggles every configuration for one model.
 * @property onToggleLevels - Applies the selected levels for one model.
 * @property onHideAll - Clears the current configuration selection.
 */
export interface ModelConfigurationFilterProps {
  preset: ModelConfigurationPreset;
  modified: boolean;
  grokBuildCount: number;
  hiddenConfigIds: ReadonlySet<string>;
  models: readonly ModelConfigurationGroup[];
  selectedConfigs: ReadonlySet<string>;
  totalCount: number;
  onPresetChange: (preset: ModelConfigurationPreset) => void;
  onToggleModel: (configs: readonly string[]) => void;
  onToggleLevels: (
    configs: readonly string[],
    selectedConfigs: ReadonlySet<string>,
  ) => void;
  onHideAll: () => void;
}

const PRESET_LABELS: Record<ModelConfigurationPreset, string> = {
  all: "All models",
  "grok-build": "Grok Build models",
};

const formatEffortLabel = (effort: string): string => {
  switch (effort.toLowerCase()) {
    case "minimal":
      return "min";
    case "medium":
      return "med";
    default:
      return effort;
  }
};

/**
 * Renders the shared model and reasoning-effort selector as one menu.
 * The trigger names the active preset, or "Custom selection" after manual edits,
 * followed by the selected count; presets, clearing, and per-model levels live inside.
 * @param props - Prepared options, controlled selection, and selection callbacks.
 * @returns A searchable menu with labeled controls and instance-specific checkbox IDs.
 */
export const ModelConfigurationFilter = ({
  preset,
  modified,
  grokBuildCount,
  hiddenConfigIds,
  models,
  selectedConfigs,
  totalCount,
  onPresetChange,
  onToggleModel,
  onToggleLevels,
  onHideAll,
}: ModelConfigurationFilterProps): ReactElement => {
  const filterId = useId();
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const visibleModels = useMemo(
    () =>
      normalizedSearchQuery.length === 0
        ? models
        : models.filter((modelGroup) =>
            modelGroup.model.toLowerCase().includes(normalizedSearchQuery),
          ),
    [models, normalizedSearchQuery],
  );

  const scopeLabel = modified ? "Custom selection" : PRESET_LABELS[preset];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`${scopeLabel}, ${selectedConfigs.size} of ${totalCount} configurations selected`}
            variant="outline"
          />
        }
      >
        <ListFilter aria-hidden data-icon="inline-start" />
        {scopeLabel}
        <Badge className="font-mono tabular-nums" variant="secondary">
          {selectedConfigs.size}/{totalCount}
        </Badge>
        <ChevronDown aria-hidden data-icon="inline-end" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80 max-w-(--available-width)"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Preset</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onValueChange={(value: ModelConfigurationPreset) =>
              onPresetChange(value)
            }
            value={modified ? "" : preset}
          >
            <DropdownMenuRadioItem value="all">
              {PRESET_LABELS.all}
              <span className="text-muted-foreground ml-auto font-mono text-xs tabular-nums">
                {totalCount}
              </span>
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              disabled={grokBuildCount === 0}
              value="grok-build"
            >
              {PRESET_LABELS["grok-build"]}
              <span className="text-muted-foreground ml-auto font-mono text-xs tabular-nums">
                {grokBuildCount}
              </span>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          {modified && (
            <p className="text-muted-foreground px-1.5 py-1 text-xs">
              Custom selection. Choose a preset to reset.
            </p>
          )}
          <DropdownMenuItem
            disabled={selectedConfigs.size === 0}
            onClick={onHideAll}
          >
            <X aria-hidden />
            Clear selection
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>Models</DropdownMenuLabel>
          <div className="px-2 pb-2">
            <InputGroup>
              <InputGroupInput
                aria-label="Search models"
                onKeyDown={(event) => {
                  if (
                    event.key.length === 1 &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.altKey
                  ) {
                    event.stopPropagation();
                  }
                }}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search models..."
                type="text"
                value={searchQuery}
              />
              <InputGroupAddon>
                <SearchIcon aria-hidden />
              </InputGroupAddon>
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  className={cn(searchQuery.length > 0 ? "flex" : "hidden")}
                  aria-label="Clear model search"
                  onClick={() => setSearchQuery("")}
                >
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </div>
        </DropdownMenuGroup>

        <DropdownMenuGroup className="flex max-h-80 flex-col gap-1 overflow-y-auto">
          {visibleModels.length === 0 ? (
            <div className="text-muted-foreground px-2 py-3 text-sm">
              No models found.
            </div>
          ) : (
            visibleModels.map((modelGroup) => {
              const configIds = modelGroup.rows.map((row) => row.config);
              const selectedLevelIds = configIds.filter((config) =>
                selectedConfigs.has(config),
              );
              const selectedLevelCount = selectedLevelIds.length;
              const totalLevelCount = modelGroup.rows.length;
              const hiddenLevelCount = modelGroup.rows.filter((row) =>
                hiddenConfigIds.has(row.config),
              ).length;
              const effortLabels = modelGroup.rows.map((row) =>
                formatEffortLabel(row.effort),
              );

              return (
                <DropdownMenuItem
                  closeOnClick={false}
                  className="focus:text-foreground focus:**:text-foreground data-highlighted:text-foreground data-highlighted:**:text-foreground flex-col items-stretch gap-2 p-2 focus:bg-transparent data-highlighted:bg-transparent"
                  key={modelGroup.model}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Checkbox
                      aria-label={`Select all ${modelGroup.model} levels`}
                      checked={selectedLevelCount === totalLevelCount}
                      id={`${filterId}-${modelGroup.model}`}
                      indeterminate={
                        selectedLevelCount > 0 &&
                        selectedLevelCount < totalLevelCount
                      }
                      onCheckedChange={() => onToggleModel(configIds)}
                    />
                    <Label
                      className="min-w-0 flex-1 truncate font-medium"
                      htmlFor={`${filterId}-${modelGroup.model}`}
                    >
                      {modelGroup.model}
                    </Label>

                    {hiddenLevelCount > 0 && (
                      <Badge className="shrink-0" variant="secondary">
                        {hiddenLevelCount} level
                        {hiddenLevelCount === 1 ? "" : "s"} hidden
                      </Badge>
                    )}

                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                      {selectedLevelCount}/{totalLevelCount}
                    </span>
                  </div>

                  <ToggleGroup
                    aria-label={`${modelGroup.model} configurations`}
                    className="ml-6 w-auto flex-wrap"
                    multiple
                    onValueChange={(values) =>
                      onToggleLevels(configIds, new Set(values))
                    }
                    size="sm"
                    spacing={1}
                    value={selectedLevelIds}
                    variant="outline"
                  >
                    {modelGroup.rows.map((row, index) => {
                      const label = effortLabels[index];
                      const harness = row.harness ? ` · ${row.harness}` : "";
                      const showHarness =
                        effortLabels.indexOf(label) !==
                        effortLabels.lastIndexOf(label);

                      return (
                        <ToggleGroupItem
                          aria-label={`${modelGroup.model} · ${row.effort}${harness}`}
                          className="max-w-full rounded-md px-2 motion-reduce:transition-none"
                          key={row.config}
                          pressed={selectedLevelIds.includes(row.config)}
                          size="sm"
                          title={row.title}
                          value={row.config}
                        >
                          <span className="truncate">
                            {label}
                            {showHarness ? harness : null}
                          </span>
                        </ToggleGroupItem>
                      );
                    })}
                  </ToggleGroup>
                </DropdownMenuItem>
              );
            })
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
