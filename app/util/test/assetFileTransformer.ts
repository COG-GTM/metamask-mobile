// eslint-disable-next-line import/no-nodejs-modules
import path from 'path';

export default {
  process(_: unknown, filename: string) {
    const assetFilename = JSON.stringify(path.basename(filename));

    return {
      code: `module.exports = ${assetFilename};`,
    };
  },
};
