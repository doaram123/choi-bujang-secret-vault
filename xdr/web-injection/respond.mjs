import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { decide } from './decide.mjs';

const SAFE_IP = /^(192\.0\.2|198\.51\.100|203\.0\.113)\.(?:[1-9]|[1-9]\d|1\d\d|2(?:[0-4]\d|5[0-5]))$/;

export function respondToAlerts(alerts, options = {}) {
  const logPath = options.logPath ?? join(process.cwd(), 'xdr', 'alerts.log');
  const ttlMinutes = Number(options.ttlMinutes ?? 60);
  const nowMs = Date.now();
  const denyRules = [];

  mkdirSync(dirname(logPath), { recursive: true });

  for (const alert of alerts) {
    const decision = decide(alert);
    const alertId = String(alert?.id ?? 'unknown');
    const srcip = String(alert?.data?.srcip ?? '');

    if (decision.action === 'alert' || decision.action === 'block') {
      const line = `${new Date(nowMs).toISOString()} [${decision.action.toUpperCase()}] alertId=${alertId} srcip=${srcip} confidence=${decision.confidence} reason="${decision.reason}"\n`;
      appendFileSync(logPath, line, 'utf8');
    }

    if (decision.action === 'block' && SAFE_IP.test(srcip)) {
      denyRules.push({
        ruleId: `xdr.webinjection.deny.${alertId}`,
        effect: 'deny',
        srcip,
        alertId,
        expiresAt: new Date(nowMs + ttlMinutes * 60 * 1000).toISOString(),
        reason: decision.reason,
      });
    }
  }

  return denyRules;
}

export function evaluateWithZtnaRules(request, denyRules = []) {
  const now = Date.now();
  const matched = denyRules.find(
    (rule) => rule.srcip === request?.srcip && Date.parse(rule.expiresAt) > now,
  );
  if (matched) {
    return {
      decision: 'deny',
      ruleId: matched.ruleId,
      alertId: matched.alertId,
      expiresAt: matched.expiresAt,
    };
  }
  return { decision: 'pass' };
}
