import Table from 'cli-table3';

export type OutputFormat = 'json' | 'table';

/**
 * Format any TDX response payload for terminal output.
 *
 * - 'json' (default): pretty-print 2-space indented.
 * - 'table': human-readable table.
 *   - Arrays of objects: one row per item; columns chosen from top-level keys.
 *   - Single object: two-column key/value.
 *   - Non-plain values are rendered: NameType → "Zh / En", PointType →
 *     "lat,lon", arrays → "[N items]", nested objects → "[obj]".
 */
export function formatOutput(data: unknown, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(data, null, 2);
  }
  return formatTable(data);
}

function formatTable(data: unknown): string {
  if (Array.isArray(data)) {
    if (data.length === 0) return '(no records)';
    return formatArrayTable(data as Record<string, unknown>[]);
  }
  if (data && typeof data === 'object') {
    return formatKVTable(data as Record<string, unknown>);
  }
  return String(data);
}

const MAX_COLUMNS = 8;
const MAX_CELL_WIDTH = 28;

function formatArrayTable(rows: Record<string, unknown>[]): string {
  const keySet = new Set<string>();
  for (const r of rows) {
    for (const k of Object.keys(r)) keySet.add(k);
    if (keySet.size >= MAX_COLUMNS) break;
  }
  const keys = [...keySet].slice(0, MAX_COLUMNS);
  const table = new Table({ head: keys, wordWrap: true, colWidths: keys.map(() => MAX_CELL_WIDTH) });
  for (const row of rows) {
    table.push(keys.map((k) => renderCell(row[k])));
  }
  return table.toString();
}

function formatKVTable(obj: Record<string, unknown>): string {
  const table = new Table({ head: ['Field', 'Value'], wordWrap: true, colWidths: [24, 60] });
  for (const [k, v] of Object.entries(obj)) {
    table.push([k, renderCell(v)]);
  }
  return table.toString();
}

function renderCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return `[${v.length} items]`;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('Zh_tw' in o && 'En' in o) {
      return `${String(o.Zh_tw ?? '')} / ${String(o.En ?? '')}`;
    }
    if ('PositionLat' in o && 'PositionLon' in o) {
      return `${String(o.PositionLat)},${String(o.PositionLon)}`;
    }
    return '[obj]';
  }
  return String(v);
}
