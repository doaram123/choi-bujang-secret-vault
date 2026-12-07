import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const SECRET_LIKE = /(?:password|secret|token|bearer|sb_secret_|sk-|eyJ[A-Za-z0-9_-]{10,})/iu;

export function readWebInjectionAlerts(fixturePath = join(process.cwd(), 'xdr', 'fixtures', 'web-injection.json')) {
  const raw = JSON.parse(readFileSync(fixturePath, 'utf8'));
  const alerts = Array.isArray(raw.alerts) ? raw.alerts : [];
  return alerts.map((alert) => {
    const desc = String(alert?.rule?.description ?? '');
    const safeDesc = SECRET_LIKE.test(desc) ? '[민감 문자열 마스킹됨]' : desc;
    return {
      timestamp: alert?.timestamp ?? '',
      srcip: alert?.data?.srcip ?? '',
      srcuser: alert?.data?.srcuser ?? '',
      level: Number(alert?.rule?.level ?? 0),
      description: safeDesc,
    };
  });
}

if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`) {
  const rows = readWebInjectionAlerts();
  for (const row of rows) {
    process.stdout.write(`${row.timestamp} | ${row.srcip} | ${row.srcuser} | L${row.level} | ${row.description}\n`);
  }
}
