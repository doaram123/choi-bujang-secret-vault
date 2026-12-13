import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha256 = (value) => createHash('sha256').update(String(value), 'utf8').digest('hex');

export function loadVerifiedPolicy(backupPath = 'backups/verified-policy.v1.json') {
  if (!existsSync(backupPath)) {
    throw new Error('검증된 안전 정책 사본이 없어 작업을 중단합니다.');
  }
  const policy = JSON.parse(readFileSync(backupPath, 'utf8'));
  const recomputed = sha256(JSON.stringify({
    version: policy.version,
    deciderRules: policy.deciderRules,
    deciderSha256: policy.deciderSha256,
    allowedRoutes: policy.allowedRoutes,
    dbAccessPolicy: policy.dbAccessPolicy,
  }));
  if (recomputed !== policy.manifestSha256) {
    throw new Error('안전 정책 사본의 무결성 해시가 일치하지 않아 작업을 중단합니다.');
  }
  return policy;
}

export function simulateAndDiffPolicy(
  backupPath = 'backups/verified-policy.v1.json',
  simPath = 'backups/simulated-compromised-policy.json',
) {
  const verified = loadVerifiedPolicy(backupPath);
  const compromised = {
    ...verified,
    version: 'simulated-compromised',
    allowedRoutes: [...verified.allowedRoutes, 'GET /api/notes'],
  };
  writeFileSync(simPath, JSON.stringify(compromised, null, 2) + '\n', 'utf8');

  const addedRoutes = compromised.allowedRoutes.filter((r) => !verified.allowedRoutes.includes(r));
  const removedRoutes = verified.allowedRoutes.filter((r) => !compromised.allowedRoutes.includes(r));

  return {
    targetVersion: verified.version,
    verifiedHash: verified.manifestSha256,
    diff: {
      version: `${compromised.version} -> ${verified.version}`,
      addedRoutesToRemove: addedRoutes,
      missingRoutesToRestore: removedRoutes,
    },
  };
}

export function restoreSimulatedPolicy(
  backupPath = 'backups/verified-policy.v1.json',
  simPath = 'backups/simulated-compromised-policy.json',
) {
  const preview = simulateAndDiffPolicy(backupPath, simPath);
  const verified = loadVerifiedPolicy(backupPath);
  writeFileSync(simPath, JSON.stringify(verified, null, 2) + '\n', 'utf8');
  return {
    restored: true,
    preview,
    currentVersion: verified.version,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const preview = simulateAndDiffPolicy();
  process.stdout.write(`복원 대상 버전: ${preview.targetVersion}\n`);
  process.stdout.write(`변경 범위(제거할 침공 경로): ${preview.diff.addedRoutesToRemove.join(', ') || '없음'}\n`);
  const result = restoreSimulatedPolicy();
  process.stdout.write(`복원 완료 버전: ${result.currentVersion} (감사 이력 및 타 서비스 규칙 보존)\n`);
}
