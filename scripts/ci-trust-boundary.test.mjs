import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(
  new URL('../.github/workflows/ci.yml', import.meta.url),
  'utf8',
);
const quality = workflow.split(/^  synthetic-owner-crossrepo:/m)[0];
function step(name) {
  const marker = `      - name: ${name}\n`;
  const start = quality.indexOf(marker);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = quality.indexOf('\n      - ', start + marker.length);
  return quality.slice(start, end < 0 ? undefined : end);
}
const trustedMain =
  "github.event_name == 'push' && github.ref == 'refs/heads/main'";

describe('Academy CI trust boundary', () => {
  it('does not persist repository credentials in the general quality job', () => {
    const checkout = quality.match(
      /      - uses: actions\/checkout@[^\n]+\n(?:        [^\n]*\n)*/,
    )?.[0];
    expect(checkout).toBeDefined();
    expect(checkout).toContain('persist-credentials: false');
    expect(quality).toMatch(/permissions:\n  contents: read/);
  });
  it('limits restricted authenticated preview state to a trusted main push', () => {
    const check = step('Check authenticated smoke configuration');
    const run = step('Run authenticated preview smoke tests');
    expect(check).toContain(`if: ${trustedMain}`);
    expect(run).toContain(`if: ${trustedMain}`);
    expect(run).toContain("steps.authenticated-smoke.outputs.ready == 'true'");
    expect(run).toContain('umask 077');
    expect(run).toContain('trap');
    expect(run).toContain('admin-state.json');
    expect(run).toContain('portal-state.json');
  });
  it('checks tracked credentials and action pins before installing dependencies', () => {
    const scan = quality.indexOf('node scripts/security-check.mjs');
    expect(scan).toBeGreaterThan(0);
    expect(scan).toBeLessThan(
      quality.indexOf('pnpm install --frozen-lockfile'),
    );
    expect(quality).toContain('node scripts/check-action-pins.mjs');
  });
});
