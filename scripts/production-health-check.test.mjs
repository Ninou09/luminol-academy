import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workflowPath = resolve('.github/workflows/production-health-check.yml');

describe('production health sign-in probes', () => {
  it('probes canonical localized entry points with current metadata titles', () => {
    const source = readFileSync(workflowPath, 'utf8');

    expect(source).toContain('"$url/en/sign-in"');
    expect(source).not.toContain('"$url/sign-in"');
    expect(source).toContain("'Learner Portal | Luminol'");
    expect(source).toContain("'Administration | Luminol Academy'");
    expect(source).toContain('$PORTAL_URL/en/sign-in');
    expect(source).toContain('$ADMIN_URL/en/sign-in');
  });
});

describe('production host migration', () => {
  it('allows health checks and Lighthouse to follow configured host origins', async () => {
    const source = readFileSync(workflowPath, 'utf8');
    for (const app of ['WEB', 'PORTAL', 'ADMIN']) {
      expect(source).toContain(`vars.LUMINOL_${app}_URL`);
    }
    const { execFileSync } = await import('node:child_process');
    const config = JSON.parse(
      execFileSync(
        process.execPath,
        ['-e', 'console.log(JSON.stringify(require("./lighthouserc.cjs")))'],
        {
          env: { ...process.env, WEB_URL: 'https://academy.example.com/path' },
          encoding: 'utf8',
        },
      ),
    );
    expect(config.ci.collect.url).toEqual([
      'https://academy.example.com/en',
      'https://academy.example.com/fr/programmes',
      'https://academy.example.com/ar/contact',
    ]);
  });
});

it('includes canonical and staging values in Turbo build environment hashing', () => {
  const config = JSON.parse(readFileSync(resolve('turbo.json'), 'utf8'));
  expect(config.globalEnv).toEqual(
    expect.arrayContaining([
      'NEXT_PUBLIC_SITE_URL',
      'NEXT_PUBLIC_PORTAL_URL',
      'LUMINOL_PUBLIC_NOINDEX',
      'VERCEL_ENV',
    ]),
  );
});
