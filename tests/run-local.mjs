import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const context = vm.createContext({
  console,
  Date,
  Utilities: {
    DigestAlgorithm: { SHA_256: 'sha256' },
    computeDigest(algorithm, value) {
      return [...createHash(algorithm).update(value).digest()];
    },
    formatDate(date) {
      return date.toISOString();
    },
  },
  SpreadsheetApp: {
    getUi() {
      return { alert(message) { console.log(message); } };
    },
  },
});

for (const file of ['Code.gs', 'Tests.gs']) {
  vm.runInContext(readFileSync(new URL('../' + file, import.meta.url), 'utf8'), context, {
    filename: file,
  });
}

vm.runInContext('runSelfTests()', context);
