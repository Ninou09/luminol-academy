import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

// Deliberately report only rule labels and file names; never print candidate
// credentials or their surrounding source. This is a conservative CI guard,
// not a replacement for a separately reviewed history/entropy scanner.
const rules = [
  [
    'private-key',
    /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----/,
  ],
  ['live-secret-key', /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}/],
  ['aws-access-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['github-token', /\bgh[oprsu]_[A-Za-z0-9_]{30,}/],
  ['github-fine-grained-token', /\bgithub_pat_[A-Za-z0-9_]{40,}/],
  ['openai-project-or-service-key', /\bsk-(?:proj|svcacct)-[A-Za-z0-9_-]{20,}/],
  ['anthropic-api-key', /\bsk-ant-api\d{2}-[A-Za-z0-9_-]{30,}/],
  ['slack-token', /\bxox[baprs]-[A-Za-z0-9-]{25,}/],
  ['resend-api-key', /\bre_[A-Za-z0-9_]{24,}/],
];

function restrictedFilename(file) {
  const name = basename(file).toLowerCase();
  return (
    (/^\.env(?:\.|$)/.test(name) &&
      !/\.(?:example|sample|template)$/.test(name)) ||
    /(?:^|[-_.])storage[-_.]?state(?:[-_.][a-z0-9-]+)*\.json$/.test(name) ||
    /\.(?:p12|pfx)$/.test(name)
  );
}

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  // The implementation contains the detection expressions themselves.
  .filter((file) => file !== 'scripts/security-check.mjs');
const findings = [];
for (const file of files) {
  const pathRules = rules.filter(([, pattern]) => pattern.test(file));
  if (pathRules.length) {
    findings.push({
      file: '<redacted filename>',
      rules: pathRules.map(([label]) => label),
    });
    continue;
  }
  if (restrictedFilename(file)) {
    findings.push({ file, rules: ['restricted-credential-file'] });
    continue;
  }
  try {
    // Do not dereference repository-provided symlinks or special files.
    if (!lstatSync(file).isFile()) {
      findings.push({ file, rules: ['unscannable-file'] });
      continue;
    }
    const content = readFileSync(file, 'utf8');
    const matched = rules
      .filter(([, pattern]) => pattern.test(content))
      .map(([label]) => label);
    if (matched.length) findings.push({ file, rules: matched });
  } catch {
    // An unreadable tracked file is a failed scan, not a clean result.
    findings.push({ file, rules: ['unscannable-file'] });
  }
}
if (findings.length) {
  process.stderr.write(
    'Potential secret exposure or unreadable tracked files (values withheld):\n',
  );
  for (const { file, rules: labels } of findings) {
    process.stderr.write(`- ${JSON.stringify(file)}: ${labels.join(', ')}\n`);
  }
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Secret scan passed for ${files.length} tracked files.\n`,
  );
}
