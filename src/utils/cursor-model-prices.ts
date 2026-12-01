import type {
  CursorModelPrice,
  CursorUsagePool,
} from "@/types-and-constants/cursor";

import {
  findSectionEnd,
  findTableStart,
  markdownText,
  normalizeHeader,
  parseModelCell,
  parseNullablePrice,
  parsePrice,
  splitTableRow,
} from "./markdown";

interface PricingSection {
  fallbackProvider?: string;
  heading: RegExp;
  label: string;
  usagePool: CursorUsagePool;
}

const PRICING_SECTIONS: readonly PricingSection[] = [
  {
    heading: /^#{2,3}\s+(?:Cursor Models|Included models)\s*$/i,
    label: "Cursor Models",
    usagePool: "cursor-models",
    fallbackProvider: "Cursor",
  },
  {
    heading: /^###\s+Model pricing\s*$/i,
    label: "Other Models",
    usagePool: "other-models",
  },
];

const MAX_MODE_ONLY_NOTE_PATTERN = /^requires max mode\b/i;
const PRICING_LIST_ITEM_PATTERN =
  /^[-*+]\s+(?<model>.+)\s+\((?<provider>[^()]+)\):\s+input (?<input>\S+)\/M, cache write (?<cacheWrite>-|\S+\/M), cache read (?<cacheRead>-|\S+\/M), output (?<output>\S+)\/M$/i;

/**
 * Determines whether the base model requires legacy Cursor Max Mode.
 *
 * Only clauses beginning with "Requires Max Mode" are considered. This avoids
 * marking a base model when the note only says its Fast variant requires it.
 *
 * @param notes - Semicolon-separated model notes.
 * @returns Whether the base model requires Max Mode on legacy plans.
 */
const parseRequiresLegacyMaxMode = (
  notes: string | null | undefined,
): boolean =>
  (notes ?? "")
    .split(";")
    .some((note) => MAX_MODE_ONLY_NOTE_PATTERN.test(note.trim()));

/**
 * Returns a Markdown table cell by its normalized column name.
 *
 * @param cells - Values from the current table row.
 * @param columnIndex - Mapping between column names and positions.
 * @param column - Column to read.
 * @returns The trimmed Markdown cell value.
 * @throws {Error} If the requested column does not exist.
 */
const getCell = (
  cells: readonly string[],
  columnIndex: ReadonlyMap<string, number>,
  column: string,
): string => {
  const position = columnIndex.get(column);

  if (position === undefined) {
    throw new Error(`Unknown pricing column: ${column}`);
  }

  return cells[position].trim();
};

/**
 * Resolves the column containing the model name.
 *
 * Cursor's tables may call this column either "Model" or "Name".
 *
 * @param columnIndex - Mapping between column names and positions.
 * @param sectionLabel - Section name used in error messages.
 * @returns The normalized model column name.
 * @throws {Error} If neither model column exists.
 */
const getModelColumn = (
  columnIndex: ReadonlyMap<string, number>,
  sectionLabel: string,
): string => {
  if (columnIndex.has("model")) {
    return "model";
  }

  if (columnIndex.has("name")) {
    return "name";
  }

  throw new Error(
    `Missing "Model" or "Name" pricing column in ${sectionLabel}`,
  );
};

/**
 * Parses a list of per-million token prices in a pricing section.
 *
 * @param lines - Pricing section contents, excluding the heading.
 * @param start - Zero-based document index of the first line.
 * @param section - Pricing-section definition.
 * @returns Models parsed from the list.
 */
const parsePricingList = (
  lines: readonly string[],
  start: number,
  section: PricingSection,
): CursorModelPrice[] => {
  const results: CursorModelPrice[] = [];

  for (const [offset, line] of lines.entries()) {
    const item = line.trim();
    if (!/^[-*+]\s+/.test(item)) continue;

    const index = start + offset;
    const fields = item.match(PRICING_LIST_ITEM_PATTERN)?.groups;
    if (!fields) {
      throw new Error(`Unexpected pricing item on Markdown line ${index + 1}`);
    }

    const model = parseModelCell(fields.model.trim());

    results.push({
      model: model.name,
      modelUrl: model.url,
      provider: markdownText(fields.provider),
      usagePool: section.usagePool,
      inputPerMillion: parsePrice(fields.input, index),
      cacheWritePerMillion: parseNullablePrice(
        fields.cacheWrite.replace(/\/M$/i, ""),
        index,
      ),
      cacheReadPerMillion: parseNullablePrice(
        fields.cacheRead.replace(/\/M$/i, ""),
        index,
      ),
      outputPerMillion: parsePrice(fields.output, index),
      requiresLegacyMaxMode: false,
      notes: null,
    });
  }

  return results;
};

/**
 * Parses one section of model prices, accepting Markdown tables and lists.
 *
 * @param lines - Cursor Markdown split into lines.
 * @param section - Pricing-section definition.
 * @returns Models parsed from the section.
 * @throws {Error} If the section or its pricing has an unexpected structure.
 */
const parsePricingSection = (
  lines: readonly string[],
  section: PricingSection,
): CursorModelPrice[] => {
  const sectionStart = lines.findIndex((line) =>
    section.heading.test(line.trim()),
  );

  if (sectionStart === -1) {
    throw new Error(`Missing "${section.label}" section`);
  }

  const sectionEnd = findSectionEnd(lines, sectionStart);
  const tableStart = findTableStart(lines, sectionStart + 1, sectionEnd);

  if (tableStart === -1) {
    const listStart = sectionStart + 1;
    const results = parsePricingList(
      lines.slice(listStart, sectionEnd),
      listStart,
      section,
    );
    if (!results.length) {
      throw new Error(`Missing "${section.label}" pricing rows`);
    }
    return results;
  }

  const headers = splitTableRow(lines[tableStart]).map(normalizeHeader);

  const columnIndex = new Map(headers.map((header, index) => [header, index]));

  const modelColumn = getModelColumn(columnIndex, section.label);

  const requiredColumns = ["input", "cache write", "cache read", "output"];

  for (const column of requiredColumns) {
    if (!columnIndex.has(column)) {
      throw new Error(`Missing pricing column "${column}" in ${section.label}`);
    }
  }

  const hasProviderColumn = columnIndex.has("provider");
  const hasNotesColumn = columnIndex.has("notes");

  if (!hasProviderColumn && !section.fallbackProvider) {
    throw new Error(`Missing pricing column "provider" in ${section.label}`);
  }

  const results: CursorModelPrice[] = [];

  // Skip the table header and separator rows.
  for (let index = tableStart + 2; index < sectionEnd; index++) {
    const line = lines[index];

    if (!line.trim()) {
      break;
    }

    const cells = splitTableRow(line);

    if (cells.length !== headers.length) {
      throw new Error(`Unexpected column count on Markdown line ${index + 1}`);
    }

    const model = parseModelCell(getCell(cells, columnIndex, modelColumn));

    const notes = hasNotesColumn
      ? markdownText(getCell(cells, columnIndex, "notes")) || null
      : null;

    const providerFromTable = hasProviderColumn
      ? markdownText(getCell(cells, columnIndex, "provider"))
      : "";

    const provider = providerFromTable || section.fallbackProvider;

    if (!provider) {
      throw new Error(`Missing provider on Markdown line ${index + 1}`);
    }

    results.push({
      model: model.name,
      modelUrl: model.url,
      provider,
      usagePool: section.usagePool,
      inputPerMillion: parsePrice(getCell(cells, columnIndex, "input"), index),
      cacheWritePerMillion: parseNullablePrice(
        getCell(cells, columnIndex, "cache write"),
        index,
      ),
      cacheReadPerMillion: parseNullablePrice(
        getCell(cells, columnIndex, "cache read"),
        index,
      ),
      outputPerMillion: parsePrice(
        getCell(cells, columnIndex, "output"),
        index,
      ),
      requiresLegacyMaxMode: parseRequiresLegacyMaxMode(notes),
      notes,
    });
  }

  if (!results.length) {
    throw new Error(`The "${section.label}" pricing table contains no models`);
  }

  return results;
};

/**
 * Extracts model prices from the included and third-party pricing sections.
 *
 * Accepts the current Grok Build pricing lists and the earlier Cursor tables.
 *
 * @param markdown - The complete models-and-pricing Markdown document.
 * @returns Models from both Cursor pricing pools.
 * @throws {Error} If a pricing section, column, row, or price does not
 * match the expected format.
 */
export const parseCursorModelPrices = (
  markdown: string,
): CursorModelPrice[] => {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");

  const results = PRICING_SECTIONS.flatMap((section) =>
    parsePricingSection(lines, section),
  );

  if (!results.length) {
    throw new Error("The pricing tables contain no models");
  }

  return results;
};
