import type { RowData, TableOptions } from "@tanstack/react-table";
import { useTable } from "@tanstack/react-table";
import { type ReactElement } from "react";

import { performanceRankingTableFeatures } from "@/components/benchmarks/ranking/performance-ranking-table-config";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** A ranking-table row with the stable configuration id required for selection. */
type PerformanceRankingTableRow = RowData & { config: string };

/**
 * Properties for the shared sortable performance-ranking table.
 *
 * @property ariaLabelledBy - ID of the heading that labels the table's containing section.
 * @property columns - Complete benchmark-specific column definitions.
 * @property data - Visible rows in their pre-table-sort order.
 * @property caption - Screen-reader-only description of the table.
 * @property emptyMessage - Message rendered when no configurations are visible.
 * @property getRowId - Returns the stable configuration identifier for a row.
 * @property activeSelectedConfig - Active configuration used to apply selected-row state.
 * @property mobileLabels - Supplemental metric labels repeated in the mobile rows.
 * @property tableClassName - Minimum-width class for the benchmark table columns.
 */
type PerformanceRankingTableProps<TRow extends PerformanceRankingTableRow> = {
  ariaLabelledBy: string;
  columns: TableOptions<
    typeof performanceRankingTableFeatures,
    TRow
  >["columns"];
  data: TRow[];
  caption: string;
  emptyMessage: string;
  getRowId: (row: TRow) => string;
  activeSelectedConfig: string | null;
  mobileLabels?: Readonly<Partial<Record<string, string>>>;
  tableClassName: string;
};

/** Returns the semantic aria-sort value for a TanStack sorting direction. */
const getAriaSort = (
  direction: false | "asc" | "desc",
): "ascending" | "descending" | "none" => {
  if (direction === "asc") return "ascending";
  if (direction === "desc") return "descending";
  return "none";
};

/**
 * Renders the shared sortable table and empty state.
 *
 * @param props - Table data, columns, selection state, and mobile labels.
 * @returns A semantic sortable ranking table.
 */
export const PerformanceRankingTable = <
  TRow extends PerformanceRankingTableRow,
>({
  activeSelectedConfig,
  ariaLabelledBy,
  caption,
  columns,
  data,
  emptyMessage,
  getRowId,
  mobileLabels,
  tableClassName,
}: PerformanceRankingTableProps<TRow>): ReactElement => {
  const table = useTable({
    columns,
    data,
    enableMultiSort: false,
    enableSortingRemoval: false,
    features: performanceRankingTableFeatures,
    getRowId: (row) => getRowId(row),
    initialState: { sorting: [{ id: "score", desc: true }] },
  });
  const tableRows = table.getRowModel().rows;

  return (
    <div className="border-border bg-card min-w-0 rounded-md border">
      <Table
        aria-labelledby={ariaLabelledBy}
        className={`ranking-table ${tableClassName}`}
        role="table"
      >
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader role="rowgroup">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} role="row">
              {headerGroup.headers.map((header) => (
                <TableHead
                  aria-sort={getAriaSort(header.column.getIsSorted())}
                  className="has-data-[compact-column]:w-px"
                  key={header.id}
                  data-column={header.column.id}
                  role="columnheader"
                  scope="col"
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody role="rowgroup">
          {tableRows.length === 0 ? (
            <TableRow role="row">
              <TableCell
                role="cell"
                className="text-muted-foreground h-24 text-center"
                data-column="empty"
                colSpan={columns.length}
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            tableRows.map((row) => (
              <TableRow
                data-state={
                  activeSelectedConfig === row.original.config
                    ? "selected"
                    : undefined
                }
                key={row.id}
                role="row"
              >
                {row.getAllCells().map((cell) => {
                  const id = cell.column.id;
                  const label = mobileLabels?.[id];
                  return (
                    <TableCell data-column={id} key={cell.id} role="cell">
                      {label && (
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground block text-xs md:hidden"
                        >
                          {label}
                        </span>
                      )}
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};
