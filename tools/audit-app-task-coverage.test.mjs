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
  manifest.apps[0].operations[0].acceptance = { passed: true, executionId: 'test-execution', verifiedAt: '2026-12-17', deployment: 'test-deployment' };
  assert.equal(auditCoverage(manifest, catalog, inventory).complete, true);
  catalog.apps.push({ softwareAppId: 2, name: 'New app' });
  assert.equal(auditCoverage(manifest, catalog, inventory).complete, false);
  catalog.apps.pop();
});
test('empty catalogs cannot pass the all-app gate', () => {
  assert.equal(auditCoverage({ apps: [] }, { apps: [] }, { apps: [] }).complete, false);
});
