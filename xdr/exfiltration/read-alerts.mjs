import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SECRET_RE = /(?:Bearer\s+[A-Za-z0-9._~+/-]{8,}|sb_secret_[A-Za-z0-9_-]+|sk-[A-Za-z0-9_-]+|password\s*[=:]\s*\S+|token\s*[=:]\s*\S+)/giu;

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(SECRET_RE, '[REDACTED]');
}

export function readExfiltrationAlerts(fixturePath = 'xdr/fixtures/exfiltration.json') {
  const raw = JSON.parse(readFileSync(fixturePath, 'utf8'));
  const alerts = Array.isArray(raw?.alerts) ? raw.alerts : [];
  return alerts.map((item) => ({
    timestamp: sanitizeText(item?.timestamp ?? ''),
    srcip: sanitizeText(item?.data?.srcip ?? 'unknown'),
    account: sanitizeText(item?.data?.srcuser ?? item?.agent?.name ?? 'anonymous'),
    ruleLevel: Number(item?.rule?.level ?? 0),
    description: sanitizeText(item?.rule?.description ?? ''),
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = readExfiltrationAlerts();
  for (const row of rows) {
    process.stdout.write(JSON.stringify(row) + '\n');
  }
}
