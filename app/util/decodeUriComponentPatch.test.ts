import { parse, parseUrl } from 'query-string';

// Covers patches/decode-uri-component+0.2.2.patch, which backports the linear
// decoder and single-pass replacement from decode-uri-component 0.5.1
// (GHSA-vcc3-ghjq-m6fr / CVE-2026-45822, GHSA-qr28-fpjm-wq7f / CVE-2026-118664).
describe('decode-uri-component patch (via query-string)', () => {
  const decode = (value: string) => parse(`v=${value}`).v;

  const distinctRuns = (count: number) => {
    let payload = '';
    for (let i = 0; i < count; i++) {
      const high = Math.floor(i / 256)
        .toString(16)
        .padStart(2, '0');
      const low = (i % 256).toString(16).padStart(2, '0');
      payload += `%${high}%${low}x`;
    }
    return `${payload}%zz`;
  };

  it('decodes well-formed input like decodeURIComponent', () => {
    expect(decode('test')).toBe('test');
    expect(decode('a+b%20c')).toBe('a b c');
    expect(decode('%C3%A5')).toBe('å');
    expect(decode('%E2%82%AC')).toBe('€');
    expect(decode('%F0%9F%98%80')).toBe('😀');
  });

  it('decodes as much as possible of malformed input without throwing', () => {
    expect(decode('%')).toBe('%');
    expect(decode('%C3%A5%')).toBe('å%');
    expect(decode('test%C3%A5%')).toBe('testå%');
    expect(decode('%C3%A5%C3%A5%')).toBe('åå%');
    expect(decode('%E0%A4%A')).toBe('%E0%A4%A');
    expect(decode('%E2%82%AC%')).toBe('€%');
    expect(decode('%FE%FF')).toBe('\uFFFD\uFFFD');
    expect(decode('%C2')).toBe('\uFFFD');
    expect(decode('%ab%ab')).toBe('%ab%ab');
    expect(decode('%41%42%ZZ')).toBe('AB%ZZ');
    expect(decode('%C3%A5%C2')).toBe('å\uFFFD');
  });

  it('decodes long malformed percent-encoded runs', () => {
    const malformed = '%ab'.repeat(5000);
    expect(decode(malformed)).toBe(malformed);
  });

  it('decodes many distinct percent-encoded runs in one malformed value', () => {
    const decoded = decode(distinctRuns(32000)) as string;
    expect(decoded.startsWith('\u0000\u0000x\u0000\u0001x')).toBe(true);
    expect(decoded).toContain('\u0000Ax');
    expect(decoded.endsWith('%zz')).toBe(true);
  });

  // The unpatched fallback runs one full-string replace per distinct run, so
  // counting replace calls catches a regression without wall-clock timing.
  it('decodes distinct runs in a bounded number of replace passes', () => {
    const replaceSpy = jest.spyOn(String.prototype, 'replace');
    try {
      decode(distinctRuns(2000));
      expect(replaceSpy.mock.calls.length).toBeLessThan(50);
    } finally {
      replaceSpy.mockRestore();
    }
  });

  it('parses hostile Ramp callback URLs', () => {
    const hostile = `https://on-ramp-content.api.cx.metamask.io/regions/fake-callback?orderId=${distinctRuns(
      32000,
    )}`;
    const parsed = parseUrl(hostile);
    expect(parsed.url).toBe(
      'https://on-ramp-content.api.cx.metamask.io/regions/fake-callback',
    );
    expect((parsed.query.orderId as string).endsWith('%zz')).toBe(true);
  });
});
