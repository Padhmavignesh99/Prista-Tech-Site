// native-run 2 expects plist <data> entries to be Node Buffers, including
// PairRecordData.toString() for iOS pairing. The patched parser returns Uint8Array.
const plist = require('plist-parser');

exports.parse = input => {
  const value = plist.parse(input);
  if (value?.PairRecordData instanceof Uint8Array) {
    value.PairRecordData = Buffer.from(value.PairRecordData);
  }
  return value;
};
exports.build = plist.build;
