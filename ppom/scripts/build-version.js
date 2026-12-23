const fs = require('fs');
const path = require('path');
const { version } = require('@blockaid/ppom_release/package.json');

const outputPath = path.resolve(
  __dirname,
  '../../app/lib/ppom/blockaid-version.ts',
);

fs.writeFileSync(
  outputPath,
  `export default { BlockaidVersion: '${version}' };\n`,
);
