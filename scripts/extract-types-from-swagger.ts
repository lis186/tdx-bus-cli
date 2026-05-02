/**
 * Half-automated TypeScript type skeleton generator from TDX Bus V3 Swagger.
 *
 * Usage:
 *   tsx scripts/extract-types-from-swagger.ts <path-to-spec.json>
 *
 * Reads a TDX swagger spec, extracts the response schemas referenced by
 * defined paths, strips the verbose PTX prefix and version suffix from schema
 * names, and prints a TypeScript skeleton on stdout. The output is a STARTING
 * POINT for hand-finishing in src/types/api.ts — DO NOT pipe directly into the
 * source file. Pre-mortem S3 mitigation: name aliases are decided manually
 * before this script runs (see naming convention block below), so the script
 * just emits raw shapes; humans rename them per convention.
 *
 * Naming convention (Phase 2):
 * - Drop `PTX.Service.DTO.{Domain}.Specification.V{N}.` prefix
 * - Drop trailing `\d+` version suffix (BusRoute4 → BusRoute)
 * - Embed tiny shapes inline rather than aliasing them at top level
 *
 * NOT run in CI; not imported at runtime. Pure dev helper.
 */

import { readFileSync } from 'node:fs';

interface SwaggerSpec {
  components?: {
    schemas?: Record<string, SwaggerSchema>;
  };
  paths?: Record<string, Record<string, SwaggerOperation>>;
}

interface SwaggerSchema {
  type?: string;
  properties?: Record<string, SwaggerSchema>;
  items?: SwaggerSchema;
  $ref?: string;
  nullable?: boolean;
  format?: string;
  allOf?: SwaggerSchema[];
}

interface SwaggerOperation {
  responses?: {
    '200'?: {
      content?: {
        'application/json'?: {
          schema?: SwaggerSchema;
        };
      };
    };
  };
}

function aliasName(fullName: string): string {
  // PTX.Service.DTO.Bus.Specification.V2.BusRoute4 → BusRoute
  const last = fullName.split('.').pop() ?? fullName;
  return last.replace(/\d+$/, '');
}

function emit(schema: SwaggerSchema, schemas: Record<string, SwaggerSchema>, depth = 0): string {
  const pad = '  '.repeat(depth);
  if (schema.$ref) {
    const name = schema.$ref.split('/').pop() ?? '';
    return aliasName(name);
  }
  if (schema.allOf && schema.allOf.length === 1 && schema.allOf[0]?.$ref) {
    return emit(schema.allOf[0], schemas, depth);
  }
  if (schema.type === 'array' && schema.items) {
    return `${emit(schema.items, schemas, depth)}[]`;
  }
  if (schema.type === 'object' || schema.properties) {
    const lines: string[] = ['{'];
    for (const [k, v] of Object.entries(schema.properties ?? {})) {
      const optional = v.nullable ? '?' : '';
      const ts =
        v.type === 'string'
          ? 'string'
          : v.type === 'integer' || v.type === 'number'
            ? 'number'
            : v.type === 'boolean'
              ? 'boolean'
              : emit(v, schemas, depth + 1);
      lines.push(`${pad}  ${k}${optional}: ${ts}${v.nullable ? ' | null' : ''};`);
    }
    lines.push(`${pad}}`);
    return lines.join('\n');
  }
  if (schema.type === 'string') return 'string';
  if (schema.type === 'integer' || schema.type === 'number') return 'number';
  if (schema.type === 'boolean') return 'boolean';
  return 'unknown';
}

function main(): void {
  const path = process.argv[2];
  if (!path) {
    process.stderr.write('Usage: tsx scripts/extract-types-from-swagger.ts <spec.json>\n');
    process.exit(2);
  }
  const spec: SwaggerSpec = JSON.parse(readFileSync(path, 'utf-8')) as SwaggerSpec;
  const schemas = spec.components?.schemas ?? {};
  const seen = new Set<string>();

  for (const [pathKey, ops] of Object.entries(spec.paths ?? {})) {
    const get = ops['get'];
    const ref = get?.responses?.['200']?.content?.['application/json']?.schema?.$ref
      ?? get?.responses?.['200']?.content?.['application/json']?.schema?.items?.$ref;
    if (!ref) continue;
    const name = ref.split('/').pop()!;
    const alias = aliasName(name);
    if (seen.has(alias)) continue;
    seen.add(alias);
    const sch = schemas[name];
    if (!sch) continue;
    process.stdout.write(`// from ${pathKey}\n`);
    process.stdout.write(`export interface ${alias} ${emit(sch, schemas)}\n\n`);
  }
}

main();
