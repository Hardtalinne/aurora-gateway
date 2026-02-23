import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { openApiDocument } from '../src/main/http/openapi.js';

const outputPath = resolve(process.cwd(), 'openapi/openapi.json');

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(openApiDocument, null, 2)}\n`, 'utf-8');

console.log(`OpenAPI exported to ${outputPath}`);
