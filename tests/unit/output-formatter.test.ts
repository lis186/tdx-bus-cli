import { describe, it, expect } from 'vitest';
import { formatOutput } from '../../src/lib/output-formatter.js';

describe('formatOutput - JSON', () => {
  it('pretty-prints with 2-space indent', () => {
    const out = formatOutput({ a: 1, b: 'x' }, 'json');
    expect(out).toBe('{\n  "a": 1,\n  "b": "x"\n}');
  });

  it('handles arrays', () => {
    const out = formatOutput([1, 2], 'json');
    expect(out).toBe('[\n  1,\n  2\n]');
  });

  it('handles null', () => {
    expect(formatOutput(null, 'json')).toBe('null');
  });
});

describe('formatOutput - table', () => {
  it('renders empty array as "(no records)"', () => {
    expect(formatOutput([], 'table')).toBe('(no records)');
  });

  it('renders array of objects with top-level keys as columns', () => {
    const out = formatOutput(
      [
        { OperatorID: '0001', OperatorCode: 'KuoKuang' },
        { OperatorID: '0002', OperatorCode: 'UBus' },
      ],
      'table'
    );
    expect(out).toContain('OperatorID');
    expect(out).toContain('OperatorCode');
    expect(out).toContain('0001');
    expect(out).toContain('UBus');
  });

  it('renders NameType as "Zh / En"', () => {
    const out = formatOutput([{ name: { Zh_tw: '台北', En: 'Taipei' } }], 'table');
    expect(out).toContain('台北 / Taipei');
  });

  it('renders PointType as "lat,lon"', () => {
    const out = formatOutput(
      [{ pos: { PositionLat: 25.04, PositionLon: 121.51 } }],
      'table'
    );
    expect(out).toContain('25.04,121.51');
  });

  it('renders nested array as "[N items]"', () => {
    const out = formatOutput([{ Stops: [1, 2, 3] }], 'table');
    expect(out).toContain('[3 items]');
  });

  it('renders nested generic object as "[obj]"', () => {
    const out = formatOutput([{ meta: { x: 1, y: 2 } }], 'table');
    expect(out).toContain('[obj]');
  });

  it('renders single object as Field / Value table', () => {
    const out = formatOutput({ VersionID: 12345, UpdateTime: '2026-05-01' }, 'table');
    expect(out).toContain('Field');
    expect(out).toContain('Value');
    expect(out).toContain('VersionID');
    expect(out).toContain('12345');
  });

  it('renders null/undefined cells as empty', () => {
    const out = formatOutput([{ a: null, b: undefined, c: 'present' }], 'table');
    expect(out).toContain('present');
  });

  it('caps columns at MAX_COLUMNS even for very wide objects', () => {
    const wide = Object.fromEntries(
      Array.from({ length: 20 }, (_, i) => [`key${i}`, i])
    );
    const out = formatOutput([wide], 'table');
    // 8 columns max → key0..key7 should appear; key19 should not be a column header
    expect(out).toContain('key0');
    expect(out).not.toContain('│ key19');
  });

  it('renders boolean and primitive non-string values', () => {
    const out = formatOutput([{ flag: true, n: 42 }], 'table');
    expect(out).toContain('true');
    expect(out).toContain('42');
  });

  it('falls back to String(...) for non-object scalar input', () => {
    expect(formatOutput(42, 'table')).toBe('42');
    expect(formatOutput('hello', 'table')).toBe('hello');
  });
});
