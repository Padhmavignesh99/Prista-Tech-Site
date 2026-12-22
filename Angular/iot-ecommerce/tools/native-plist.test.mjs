import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const fromPackage = name => createRequire(require.resolve(name + '/package.json'));

test('Capacitor reads the app plist and native-run can decode iOS pairing data', () => {
  const cli = fromPackage('@capacitor/cli')('plist');
  const info = cli.parse(readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8'));
  assert.ok(info.CFBundleIdentifier);
  assert.deepEqual(cli.parse(cli.build(info)), info);

  const native = fromPackage('native-run')('plist');
  const record = { HostID: 'test-fixture' };
  const value = native.parse(native.build({ PairRecordData: Buffer.from(native.build(record)) }));
  assert.ok(Buffer.isBuffer(value.PairRecordData));
  assert.deepEqual(native.parse(value.PairRecordData.toString()), record);
});
