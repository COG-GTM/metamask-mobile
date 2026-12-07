/* eslint-disable import/no-nodejs-modules */
import fs from 'fs';
import path from 'path';

// CVE-2026-140009: memory exhaustion in `ws`, fixed in these releases per major.
const PATCHED_WS_VERSIONS: Record<number, [number, number, number]> = {
  5: [5, 2, 8],
  6: [6, 2, 7],
  7: [7, 5, 14],
  8: [8, 23, 0],
};

const getLockedWsVersions = (): string[] => {
  const lockfile = fs
    .readFileSync(path.resolve(__dirname, '../../../yarn.lock'), 'utf8')
    .replace(/\r\n/g, '\n');
  return lockfile
    .split(/\n\n+/)
    .filter((entry) => /^"?ws@/.test(entry))
    .map((entry) => {
      const match = entry.match(/^\s+version "([^"]+)"/m);
      if (!match) {
        throw new Error(`No version found for lockfile entry:\n${entry}`);
      }
      return match[1];
    });
};

const isPatched = (version: string): boolean => {
  const parts = version.split('-')[0].split('.').map(Number);
  const patched = PATCHED_WS_VERSIONS[parts[0]];
  if (parts[0] > 8) return true;
  if (!patched) return false;
  for (let i = 0; i < 3; i++) {
    if (parts[i] !== patched[i]) return parts[i] > patched[i];
  }
  return true;
};

describe('ws lockfile guard (CVE-2026-140009)', () => {
  it('locks at least one ws version', () => {
    expect(getLockedWsVersions().length).toBeGreaterThan(0);
  });

  it('only locks patched ws versions', () => {
    const vulnerable = getLockedWsVersions().filter((v) => !isPatched(v));
    expect(vulnerable).toEqual([]);
  });

  it.each([
    ['8.18.1', false],
    ['8.23.0', true],
    ['7.5.10', false],
    ['7.5.14', true],
    ['6.2.3', false],
    ['6.2.7', true],
    ['5.2.7', false],
    ['5.2.8', true],
    ['4.1.0', false],
    ['9.0.0', true],
  ])('treats ws %s as patched=%s', (version, expected) => {
    expect(isPatched(version)).toBe(expected);
  });
});
