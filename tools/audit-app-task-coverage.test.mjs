import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditCoverage } from './audit-app-task-coverage.mjs';

const catalog = { apps: [{ softwareAppId: 1, name: 'Real app' }] };
test('transport readiness and a sample product cannot satisfy a real catalog app', () => {
  const report = auditCoverage({ apps: [] }, catalog, { apps: [{ softwareAppId: 101, availability: 'available', actions: ['create_note'] }] });
  assert.equal(report.complete, false);
  assert.ok(report.apps[0].blockers.includes('licensed_test_context_missing'));
});
test('all operations need advertised capabilities and deployment acceptance evidence', () => {
  const manifest = { apps: [{ softwareAppId: 1, operationInventoryReviewed: true, operations: [{ operation: 'Create', action: 'create', acceptance: null }] }] };
  const inventory = { apps: [{ softwareAppId: 1, availability: 'available', authorizationRequired: false, actions: ['create'] }] };
  assert.equal(auditCoverage(manifest, catalog, inventory).complete, false);
  manifest.apps[0].operations[0].acceptance = { passed: true, executionId: 'test-execution', verifiedAt: '2024-12-17', deployment: 'test-deployment' };
  assert.equal(auditCoverage(manifest, catalog, inventory).complete, true);
  catalog.apps.push({ softwareAppId: 2, name: 'New app' });
  assert.equal(auditCoverage(manifest, catalog, inventory).complete, false);
  catalog.apps.pop();
});
test('empty catalogs cannot pass the all-app gate', () => {
  assert.equal(auditCoverage({ apps: [] }, { apps: [] }, { apps: [] }).complete, false);
});

test('partial catalogs, duplicate identities and malformed evidence fail the release gate', () => {
  const acceptance = { passed: true, executionId: 'execution-1', verifiedAt: '2025-01-01T00:00:00Z', deployment: 'stage' };
  const product = { softwareAppId: 1, name: 'Real app' };
  const operation = { operation: 'Read', action: 'read', acceptance };
  const manifest = { apps: [{ ...product, operationInventoryReviewed: true, operations: [operation] }] };
  const source = { apps: [product], deployment: 'stage' };
  const inventory = { apps: [{ ...product, availability: 'available', authorizationRequired: false, actions: ['read'] }] };
  const ready = () => auditCoverage(manifest, source, inventory).complete;
  assert.equal(ready(), true);
  for (const invalid of [{ passed: 'false' }, { executionId: ' ' }, { verifiedAt: 'invalid' }, { verifiedAt: '2025-02-30' },
    { verifiedAt: '2999-01-01' }, { deployment: 'other' }]) {
    operation.acceptance = { ...acceptance, ...invalid };
    assert.equal(ready(), false);
  }
  operation.acceptance = acceptance;
  source.apps.push(product);
  assert.equal(ready(), false);
  source.apps.pop();
  manifest.apps.push({ softwareAppId: null, name: 'Unmapped' });
  assert.equal(ready(), false);
  manifest.apps[1].softwareAppId = 2;
  assert.deepEqual(auditCoverage(manifest, source, inventory).missingFromCatalog, [2]);
  assert.equal(ready(), false);
  manifest.apps.pop();
  inventory.apps[0].actions = 'read_all';
  assert.equal(ready(), false);
});

function releaseFixture() {
  const receipt = { executionId: 'exec-1', deployment: 'stage-A', verifiedAt: '2025-01-01T00:00:00Z', passed: true };
  const operation = { operation: 'List', action: 'list', acceptance: receipt };
  const definition = { softwareAppId: 1, operationInventoryReviewed: true, operations: [operation] };
  const context = { softwareAppId: 1, groupId: null, availability: 'available', authorizationRequired: false,
    taskState: 'ready', actions: ['list'] };
  const inventory = { apps: [context] };
  const source = { ...catalog, deployment: 'stage-A' };
  return { context, receipt, operation, definition, inventory, source,
    check: () => auditCoverage({ apps: [definition] }, source, inventory) };
}

test('every personal and group context requires its own matching receipt', () => {
  const { check, context, receipt, operation, inventory } = releaseFixture();
  assert.equal(check().complete, true);
  inventory.apps.push({ ...context, groupId: 42 });
  assert.equal(check().complete, false);
  operation.acceptance = [receipt, { ...receipt, groupId: 41, executionId: 'exec-2' }];
  assert.equal(check().complete, false);
  operation.acceptance[1].groupId = 42;
  assert.equal(check().complete, true);
  operation.acceptance[1].executionId = ' EXEC-1 ';
  assert.equal(check().complete, false);
});

test('separate user contexts cannot borrow another user’s personal receipt', () => {
  const { check, context, receipt, operation, inventory } = releaseFixture();
  inventory.apps.push({ ...context });
  assert.ok(check().apps[0].blockers.includes('ambiguous_test_context'));
  inventory.apps[1].contextId = 'user-b';
  context.contextId = 'user-a';
  operation.acceptance = [{ ...receipt, contextId: 'user-a' }, { ...receipt, executionId: 'exec-2', contextId: 'user-c' }];
  assert.equal(check().complete, false);
  operation.acceptance[1].contextId = 'user-b';
  assert.equal(check().complete, true);
});

test('unreviewed actions, contradictory task state and foreign evidence fail closed', () => {
  const { check, context, receipt, inventory } = releaseFixture();
  context.actions.push('write');
  assert.ok(check().apps[0].blockers.includes('unreviewed_advertised_action'));
  context.actions.pop();
  context.taskState = 'authorization_required';
  assert.equal(check().complete, false);
  context.taskState = 'ready';
  inventory.deployment = 'stage-B';
  assert.equal(check().complete, false);
  inventory.deployment = 'stage-A';
  receipt.softwareAppId = 2;
  assert.equal(check().complete, false);
  receipt.softwareAppId = 1;
  receipt.action = 'write';
  assert.equal(check().complete, false);
  receipt.action = 'list';
  assert.equal(check().complete, true);
});

test('a release cannot combine results from different deployments or repeat one execution', () => {
  const { check, context, receipt, definition, source } = releaseFixture();
  delete source.deployment;
  context.actions.push('write');
  const second = { ...receipt, deployment: 'stage-B', executionId: 'exec-2' };
  definition.operations.push({ operation: 'Write', action: 'write', acceptance: second });
  assert.equal(check().complete, false);
  second.deployment = receipt.deployment;
  assert.equal(check().complete, true);
  second.executionId = receipt.executionId;
  assert.ok(check().apps[0].blockers.includes('reused_execution_receipt'));
});
