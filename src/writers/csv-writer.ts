import fs from 'fs-extra';
import path from 'path';
import { stringify } from 'csv-stringify/sync';

type CsvRow = Record<string, unknown>;

function flattenValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    // Join array values with semicolons
    return value.map((v) => flattenValue(v)).join('; ');
  }
  if (typeof value === 'object') {
    // For objects, try to get a name or id, otherwise stringify
    const obj = value as Record<string, unknown>;
    if (obj.name) return String(obj.name);
    if (obj.id) return String(obj.id);
    return JSON.stringify(value);
  }
  return String(value);
}

function flattenRow(row: CsvRow): Record<string, string> {
  const flattened: Record<string, string> = {};
  for (const [key, value] of Object.entries(row)) {
    flattened[key] = flattenValue(value);
  }
  return flattened;
}

export async function writeCsv(
  outputDir: string,
  filename: string,
  data: CsvRow[]
): Promise<string> {
  if (data.length === 0) {
    return '';
  }

  const csvDir = path.join(outputDir, 'csv');
  await fs.ensureDir(csvDir);

  // Flatten all rows
  const flattenedData = data.map(flattenRow);

  // Get all unique keys across all rows
  const allKeys = new Set<string>();
  for (const row of flattenedData) {
    for (const key of Object.keys(row)) {
      allKeys.add(key);
    }
  }

  const columns = Array.from(allKeys).sort();

  const csvContent = stringify(flattenedData, {
    header: true,
    columns,
  });

  const filePath = path.join(csvDir, `${filename}.csv`);
  await fs.writeFile(filePath, csvContent);

  return filePath;
}
