import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditInternalDestinations,
  collectStaticIds,
  extractRoutePaths,
} from '../src/lib/internalLinkAudit.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
    })
  );
  return nested.flat();
}

const sourceFiles = (await listFiles(path.join(projectRoot, 'src'))).filter(
  (filePath) =>
    /\.(?:ts|tsx)$/.test(filePath) && !/\.test\.(?:ts|tsx)$/.test(filePath)
);
const sources = await Promise.all(
  sourceFiles.map(async (filePath) => ({
    filePath: path.relative(projectRoot, filePath),
    source: await readFile(filePath, 'utf8'),
  }))
);
const appSource = await readFile(path.join(projectRoot, 'src/App.tsx'), 'utf8');
const publicFiles = await listFiles(path.join(projectRoot, 'public'));
const publicAssets = new Set(
  publicFiles.map((filePath) =>
    `/${path.relative(path.join(projectRoot, 'public'), filePath).split(path.sep).join('/')}`
  )
);

const result = auditInternalDestinations({
  sources,
  routePaths: extractRoutePaths(appSource),
  anchorIds: collectStaticIds(sources),
  publicAssets,
});

if (result.failures.length > 0) {
  console.error(`Found ${result.failures.length} broken internal link(s):`);
  for (const failure of result.failures) {
    console.error(
      `- ${failure.filePath}:${failure.line} ${failure.destination}: ${failure.reason}`
    );
  }
  process.exitCode = 1;
} else {
  console.log(`Checked ${result.checked} internal destinations; no broken links found.`);
}
