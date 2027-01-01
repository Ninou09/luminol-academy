import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const scanner = fileURLToPath(new URL('./security-check.mjs', import.meta.url));
const synthetic = (prefix, length) => prefix + 'A'.repeat(length);
function fixture(callback) {
  const dir = mkdtempSync(join(tmpdir(), 'luminol-secret-test-'));
  try {
    execFileSync('git', ['init', '-q', dir]);
    const add = (path, content) => {
      writeFileSync(join(dir, path), content);
      execFileSync('git', ['add', '--', path], { cwd: dir });
    };
    const scan = () =>
      spawnSync(process.execPath, [scanner], { cwd: dir, encoding: 'utf8' });
    return callback({ dir, add, scan });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('tracked secret scan', () => {
  it.each([
    ['GitHub fine-grained PAT', ['github', 'pat', ''].join('_'), 80],
    ['OpenAI project key', ['sk', 'proj', ''].join('-'), 64],
    ['Anthropic key', ['sk', 'ant', 'api03', ''].join('-'), 64],
    ['AWS temporary key', 'AS' + 'IA', 16],
    ['GitHub user token', 'gh' + 'u_', 36],
    ['Slack token', 'xox' + 'b-', 48],
    ['Resend key', 're' + '_', 32],
  ])(
    'blocks synthetic %s without echoing the secret',
    (_name, prefix, length) => {
      fixture(({ add, scan }) => {
        const token = synthetic(prefix, length);
        add('config.txt', 'VALUE=' + token);
        const result = scan();
        expect(result.status).toBe(1);
        expect(result.stderr).toContain('config.txt');
        expect(result.stderr).not.toContain(token);
        expect(result.stdout).not.toContain(token);
      });
    },
  );
  it('blocks tracked environment and credential state files, but accepts templates', () => {
    fixture(({ add, scan }) => {
      add('.env.example', 'OPENAI_API_KEY=replace-me');
      expect(scan().status).toBe(0);
      add('.env.local', 'CUSTOM_VARIABLE=value');
      add('playwright-storage-state.json', '{}');
      const result = scan();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('.env.local');
      expect(result.stderr).toContain('playwright-storage-state.json');
    });
  });
  it('checks lockfiles and never prints credentials embedded in filenames', () => {
    fixture(({ add, scan }) => {
      const token = synthetic(['sk', 'proj', ''].join('-'), 64);
      add('pnpm-lock.yaml', 'registry: ' + token);
      add(token + '.txt', 'ordinary text');
      const result = scan();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('pnpm-lock.yaml');
      expect(result.stderr).toContain('<redacted filename>');
      expect(result.stderr).not.toContain(token);
    });
  });

  it('retains the original credential detectors', () => {
    fixture(({ add, scan }) => {
      add('.env.production.example', 'KEY=replace-me');
      expect(scan().status).toBe(0);
      const token = synthetic('sk' + '_live_', 32);
      add('legacy.txt', token);
      expect(scan().status).toBe(1);
      expect(scan().stderr).not.toContain(token);
    });
  });
  it('does not silently follow a tracked symbolic link outside the checkout', () => {
    fixture(({ dir, scan }) => {
      symlinkSync('/nonexistent/fixture-secret', join(dir, 'linked.txt'));
      execFileSync('git', ['add', '--', 'linked.txt'], { cwd: dir });
      const result = scan();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('linked.txt');
      expect(result.stderr).not.toContain('/nonexistent/fixture-secret');
    });
  });
  it('reports an actual empty clean fixture without secret values', () => {
    fixture(({ add, scan }) => {
      add('readme.txt', 'Example: API key set in the environment.');
      expect(scan().status).toBe(0);
    });
  });
});
