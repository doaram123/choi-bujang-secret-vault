import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decide } from './decide.mjs';

const DEFAULT_TTL_MS = 60 * 60 * 1000;

export function respondPersistence(alerts, options = {}) {
  const root = options.root || process.cwd();
  const nowMs = typeof options.nowMs === 'number' ? options.nowMs : Date.now();
  const ttlMs = typeof options.ttlMs === 'number' ? options.ttlMs : DEFAULT_TTL_MS;

  const logPath = join(root, 'xdr', 'alerts.log');
  const dynamicRulePath = join(root, 'xdr', 'persistence', 'active-block-rules.json');

  mkdirSync(join(root, 'xdr', 'persistence'), { recursive: true });

  const existingRules = existsSync(dynamicRulePath)
    ? JSON.parse(readFileSync(dynamicRulePath, 'utf8'))
    : [];
  const activeRules = Array.isArray(existingRules)
    ? existingRules.filter((r) => typeof r.expiresAt === 'string' && Date.parse(r.expiresAt) > nowMs)
    : [];

  const list = Array.isArray(alerts) ? alerts : [];
  const addedBlockRules = [];

  for (const alert of list) {
    const decision = decide(alert);
    const alertId = typeof alert?.id === 'string' ? alert.id : 'unknown';
    const srcip = typeof alert?.data?.srcip === 'string' ? alert.data.srcip : 'unknown';
    const hostName = typeof alert?.agent?.name === 'string' ? alert.agent.name : 'unknown';
    const timestamp = new Date(nowMs).toISOString();

    const logLine = JSON.stringify({
      timestamp,
      module: 'persistence',
      alertId,
      hostName,
      srcip,
      action: decision.action,
      confidence: decision.confidence,
      reason: decision.reason,
    });
    appendFileSync(logPath, logLine + '\n', 'utf8');

    // 명확한 차단 후보(block)만 ZTNA 판정기 동적 격리 규칙으로 등록 (정상 사용자·alert·record 제외)
    if (decision.action === 'block' && srcip !== 'unknown') {
      const ruleEntry = {
        ruleId: 'xdr.persistence.' + alertId,
        alertId,
        isolatedHost: hostName,
        blockedSrcIp: srcip,
        reason: decision.reason,
        createdAt: timestamp,
        expiresAt: new Date(nowMs + ttlMs).toISOString(),
      };
      const idx = activeRules.findIndex((r) => r.alertId === alertId);
      if (idx >= 0) {
        activeRules[idx] = ruleEntry;
      } else {
        activeRules.push(ruleEntry);
      }
      addedBlockRules.push(ruleEntry);
    }
  }

  writeFileSync(dynamicRulePath, JSON.stringify(activeRules, null, 2) + '\n', 'utf8');

  return {
    processed: list.length,
    blockedCount: addedBlockRules.length,
    activeBlockRules: activeRules,
  };
}
