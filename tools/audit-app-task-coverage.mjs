import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const hasText = value => typeof value === 'string' && value.trim().length > 0;
const validId = id => Number.isSafeInteger(id) && id > 0;

// groupId mirrors list_purchased_apps. An opaque contextId distinguishes multiple
// licensed test identities in the same personal or group workspace.
function contextKey(row) {
  if (!row || (row.groupId != null && !validId(row.groupId))) return null;
  if (row.contextId !== undefined && !hasText(row.contextId)) return null;
  return JSON.stringify([row.groupId ?? null, row.contextId?.trim() ?? null]);
}

function hasEvidence(acceptance, deployment) {
  if (acceptance?.passed !== true || !hasText(acceptance.executionId) || !hasText(acceptance.deployment)) return false;
  if (deployment !== undefined && acceptance.deployment !== deployment) return false;
  const timestamp = acceptance.verifiedAt;
  return hasText(timestamp) && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(timestamp) &&
    Number.isFinite(Date.parse(timestamp)) && Date.parse(timestamp) <= Date.now() &&
    new Date(timestamp.slice(0, 10)).toISOString().startsWith(timestamp.slice(0, 10));
}

// A healthy MCP transport or a reference app must never satisfy real product coverage.
export function auditCoverage(manifest, catalog, inventory) {
  if (![manifest.apps, catalog.apps, inventory.apps].every(Array.isArray)) throw new Error('Each document requires an apps array.');
  const catalogIds = new Set(catalog.apps.map(app => app.softwareAppId));
  const unmapped = manifest.apps.filter(app => !validId(app.softwareAppId)).map(app => app.name);
  const missingFromCatalog = [...new Set([...manifest.apps, ...inventory.apps]
    .map(app => app.softwareAppId).filter(id => validId(id) && !catalogIds.has(id)))];
  const executions = new Set();
  let deployment = catalog.deployment ?? inventory.deployment;
  const rows = catalog.apps.map(product => {
    const id = product.softwareAppId;
    const definitions = manifest.apps.filter(app => app.softwareAppId === id);
    const contexts = inventory.apps.filter(app => app.softwareAppId === id);
    const blockers = [];
    if (!validId(id)) blockers.push('invalid_product_id');
    if ((catalog.deployment !== undefined && !hasText(catalog.deployment)) ||
        (inventory.deployment !== undefined && (!hasText(inventory.deployment) || inventory.deployment !== deployment)))
      blockers.push('invalid_or_mismatched_deployment');
    if (catalog.apps.filter(app => app.softwareAppId === id).length > 1) blockers.push('duplicate_product_id');
    if (definitions.length !== 1) blockers.push('coverage_mapping_missing_or_ambiguous');
    const definition = definitions.length === 1 ? definitions[0] : null;
    if (definition?.operationInventoryReviewed !== true) blockers.push('business_operation_inventory_unreviewed');
    const operations = Array.isArray(definition?.operations) ? definition.operations : [];
    if (!operations.length) blockers.push('business_operations_missing');
    if (!contexts.length) blockers.push('licensed_test_context_missing');
    const contextKeys = new Set(contexts.map(contextKey));
    if (contextKeys.has(null) || contextKeys.size !== contexts.length) blockers.push('ambiguous_test_context');
    const reviewedActions = new Set(operations.map(operation => operation.action));
    if (contexts.some(app => Array.isArray(app.actions) && app.actions.some(action => !hasText(action) || !reviewedActions.has(action))))
      blockers.push('unreviewed_advertised_action');
    if (contexts.some(app => app.availability !== 'available' || app.authorizationRequired !== false ||
        (app.taskState !== undefined && app.taskState !== 'ready') || !Array.isArray(app.actions) || !app.actions.length ||
        new Set(app.actions).size !== app.actions.length))
      blockers.push('app_not_task_ready');
    const names = new Set();
    for (const operation of operations) {
      if (!hasText(operation.operation) || names.has(operation.operation.trim())) blockers.push('ambiguous_operation');
      else names.add(operation.operation.trim());
      if (!hasText(operation.action) || contexts.some(app => !Array.isArray(app.actions) || !app.actions.includes(operation.action))) blockers.push(`action_missing:${operation.operation}`);
      const receipts = Array.isArray(operation.acceptance) ? operation.acceptance : [operation.acceptance];
      const verified = new Set();
      for (const receipt of receipts) {
        const key = contextKey(receipt);
        if (key === null || !contextKeys.has(key) || verified.has(key) || !hasEvidence(receipt, deployment) ||
            (receipt.softwareAppId !== undefined && receipt.softwareAppId !== id) ||
            (receipt.action !== undefined && receipt.action !== operation.action)) {
          blockers.push(`live_acceptance_missing:${operation.operation}`);
          continue;
        }
        deployment ??= receipt.deployment;
        const execution = receipt.executionId.trim().toLowerCase();
        if (executions.has(execution)) blockers.push('reused_execution_receipt');
        executions.add(execution);
        verified.add(key);
      }
      if (verified.size !== contextKeys.size || !verified.size)
        blockers.push(`live_acceptance_missing:${operation.operation}`);
    }
    return { softwareAppId: id, name: product.name, ready: blockers.length === 0, blockers: [...new Set(blockers)] };
  });
  const complete = rows.length > 0 && rows.every(row => row.ready) && !unmapped.length && !missingFromCatalog.length
    && inventory.apps.every(app => validId(app.softwareAppId));
  return { complete, apps: rows, unmapped, missingFromCatalog };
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
  main().catch(() => { process.stderr.write('Cannot audit coverage. Check the manifest, catalog and inventory JSON inputs.\n'); process.exitCode = 2; });
