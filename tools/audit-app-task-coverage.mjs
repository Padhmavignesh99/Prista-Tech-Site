import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// A healthy MCP transport or a reference app must never satisfy real product coverage.
export function auditCoverage(manifest, catalog, inventory) {
  if (![manifest.apps, catalog.apps, inventory.apps].every(Array.isArray)) throw new Error('Each document requires an apps array.');
  const rows = catalog.apps.map(product => {
    const id = product.softwareAppId;
    const definitions = manifest.apps.filter(app => app.softwareAppId === id);
    const contexts = inventory.apps.filter(app => app.softwareAppId === id);
    const blockers = [];
    if (!Number.isSafeInteger(id) || id <= 0) blockers.push('invalid_product_id');
    if (definitions.length !== 1) blockers.push('coverage_mapping_missing_or_ambiguous');
    const definition = definitions.length === 1 ? definitions[0] : null;
    if (!definition?.operationInventoryReviewed) blockers.push('business_operation_inventory_unreviewed');
    if (!definition?.operations?.length) blockers.push('business_operations_missing');
    if (!contexts.length) blockers.push('licensed_test_context_missing');
    if (contexts.some(app => app.availability !== 'available' || app.authorizationRequired !== false || !app.actions?.length))
      blockers.push('app_not_task_ready');
    for (const operation of definition?.operations ?? []) {
      if (!operation.action || contexts.some(app => !app.actions?.includes(operation.action))) blockers.push(`action_missing:${operation.operation}`);
      if (!operation.acceptance?.passed || !operation.acceptance?.executionId || !operation.acceptance?.verifiedAt || !operation.acceptance?.deployment)
        blockers.push(`live_acceptance_missing:${operation.operation}`);
    }
    return { softwareAppId: id, name: product.name, ready: blockers.length === 0, blockers: [...new Set(blockers)] };
  });
  return { complete: rows.length > 0 && rows.every(row => row.ready), apps: rows,
    unmapped: manifest.apps.filter(app => !Number.isSafeInteger(app.softwareAppId) || app.softwareAppId <= 0).map(app => app.name) };
}

async function main() {
  const args = process.argv.slice(2);
  const flags = Object.fromEntries(args.reduce((pairs, arg, index) => index % 2 === 0 ? [...pairs, [arg, args[index + 1]]] : pairs, []));
  if (!flags['--manifest'] || !flags['--catalog'] || !flags['--inventory'])
    throw new Error('Usage: node tools/audit-app-task-coverage.mjs --manifest docs/app-task-coverage.json --catalog catalog.json --inventory inventory.json');
  const [manifest, catalog, inventory] = await Promise.all(['--manifest', '--catalog', '--inventory'].map(async key => JSON.parse(await readFile(flags[key], 'utf8'))));
  const result = auditCoverage(manifest, catalog, inventory);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  process.exitCode = result.complete ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(error => { process.stderr.write(error.message + '\n'); process.exitCode = 2; });
