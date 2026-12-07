/* eslint-disable import/no-nodejs-modules */
import fs from 'fs';
import path from 'path';

// CVE-2026-140238 / GHSA-mpg7-vg3p-wc3m: node-tar < 8.0.0 lets a newline in a
// PAX header value forge entry attributes (e.g. `path`) on extraction.
const MIN_TAR_MAJOR = 8;
const REPO_ROOT = path.resolve(__dirname, '../../..');
const LOCKFILES = [
  'yarn.lock',
  '.github/scripts/yarn.lock',
  'scripts/generate-attributions/yarn.lock',
];

const getLockedTarVersions = (lockfile: string): string[] => {
  const contents = fs.readFileSync(path.join(REPO_ROOT, lockfile), 'utf8');
  return [
    ...contents.matchAll(/^"?tar@[^\n]*:\n\s+version "([^"]+)"/gm),
  ].map(([, version]) => version);
};

const getMajor = (version: string): number =>
  parseInt(version.split('.')[0], 10);

describe('node-tar CVE-2026-140238 guard', () => {
  it.each(LOCKFILES)('%s only locks tar >= 8.0.0', (lockfile) => {
    const versions = getLockedTarVersions(lockfile);

    expect(versions.length).toBeGreaterThan(0);
    versions.forEach((version) => {
      expect(getMajor(version)).toBeGreaterThanOrEqual(MIN_TAR_MAJOR);
    });
  });

  it('installs tar >= 8.0.0', () => {
    const { version } = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, 'node_modules/tar/package.json'),
        'utf8',
      ),
    );

    expect(getMajor(version)).toBeGreaterThanOrEqual(MIN_TAR_MAJOR);
  });
});
