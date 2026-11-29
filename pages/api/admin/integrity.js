import { createAdminHandler } from '../../../lib/api/adminCrudHandler.js';
import { query } from '../../../lib/infra/db.js';
import { getRedisInstance } from '../../../lib/infra/redis.js';
import { logger } from '../../../lib/infra/logger.js';
import { getAvailableBackups } from '../../../scripts/backup.js';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { uploadsRoot, legacyUploadsRoot } from '../../../lib/infra/storage.js';

/**
 * Endpoint de verificação de integridade do sistema.
 *
 * GET /api/admin/integrity — Retorna diagnóstico completo do sistema
 */

async function handleGet(req, res) {
  const checks = {
    database: { status: 'unknown', label: 'Banco de Dados', details: {} },
    cache: { status: 'unknown', label: 'Cache/Redis', details: {} },
    storage: { status: 'unknown', label: 'Armazenamento', details: {} },
    backup: { status: 'unknown', label: 'Backup', details: {} },
    system: { status: 'ok', label: 'Sistema', details: {} },
  };

  // ── 1. Verificação do Banco de Dados ──────────────────────────
  try {
    const start = Date.now();
    await query('SELECT 1');
    const latency = Date.now() - start;

    // Verifica tamanho do banco e conexões ativas
    const dbInfo = await query(`
      SELECT
        pg_database_size(current_database()) as db_size,
        numbackends as connections
      FROM pg_stat_database
      WHERE datname = current_database()
    `);

    checks.database.status = 'ok';
    checks.database.details = {
      connected: true,
      latency: `${latency}ms`,
      size: dbInfo.rows[0]?.db_size
        ? formatBytes(parseInt(dbInfo.rows[0].db_size))
        : 'Desconhecido',
      connections: dbInfo.rows[0]?.connections || 0,
    };
  } catch (error) {
    logger.error('Integrity', 'Falha ao verificar banco de dados:', error);
    checks.database.status = 'error';
    checks.database.details = {
      connected: false,
      error: 'Erro ao consultar o banco de dados.',
    };
  }

  // ── 2. Verificação do Redis/Cache ─────────────────────────────
  const redisAvailable = !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
  const redis = redisAvailable ? getRedisInstance() : null;
  if (redis) {
    try {
      const pingResult = await redis.ping();
      checks.cache.status = pingResult === 'PONG' ? 'ok' : 'degraded';
      checks.cache.details = {
        connected: pingResult === 'PONG',
        type: 'Upstash Redis',
      };
    } catch (error) {
      logger.error('Integrity', 'Falha ao verificar Redis:', error);
      checks.cache.status = 'degraded';
      checks.cache.details = {
        connected: false,
        error: 'Erro ao consultar o serviço de cache.',
      };
    }
  } else {
    checks.cache.status = 'warning';
    checks.cache.details = {
      connected: false,
      message: 'Redis não configurado. Cache em memória sendo utilizado.',
    };
  }

  // ── 3. Verificação de Armazenamento ──────────────────────────
  try {
    // Diretório ativo (fora de `public/` — ver pages/api/upload-image.js) +
    // legado em `public/uploads`, que continua ocupando disco e sendo servido
    // por fallback em pages/api/uploads/[...path].js.
    // A resolução vive em `lib/infra/storage.js` (ver o comentário de lá sobre
    // por que o acesso dinâmico e o aviso do build são esperados).
    const uploadsDir = uploadsRoot();
    const legacyUploadsDir = legacyUploadsRoot();
    const displayPath = (dir) => {
      const rel = path.relative(process.cwd(), dir);
      return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? `/${rel}` : dir;
    };
    const existingDirs = [];
    for (const dir of [uploadsDir, legacyUploadsDir]) {
      try {
        await fs.promises.access(dir);
        existingDirs.push(dir);
      } catch {
        // Diretório ausente — não entra na lista ativa
      }
    }

    if (existingDirs.length > 0) {
      const stats = await fs.promises.statfs(existingDirs[0]);

      // Calcula tamanho total dos uploads de forma assíncrona (ativo + legado)
      let totalFiles = 0;
      let totalSize = 0;
      const calculateSize = async (dir) => {
        const entries = await fs.promises.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isFile()) {
            const fileStat = await fs.promises.stat(fullPath);
            totalSize += fileStat.size;
          } else if (entry.isDirectory()) {
            await calculateSize(fullPath);
          }
        }
      };
      for (const dir of existingDirs) {
        const rootEntries = await fs.promises.readdir(dir);
        totalFiles += rootEntries.length;
        await calculateSize(dir);
      }

      checks.storage.status = 'ok';
      checks.storage.details = {
        uploadsPath: displayPath(uploadsDir),
        legacyUploadsPath: displayPath(legacyUploadsDir),
        totalFiles,
        totalSize: formatBytes(totalSize),
        diskFree: formatBytes(stats.bsize * stats.bavail),
        diskTotal: formatBytes(stats.bsize * stats.blocks),
      };
    } else {
      checks.storage.status = 'warning';
      checks.storage.details = {
        message: 'Diretório de uploads não encontrado',
        path: displayPath(uploadsDir),
        legacyPath: displayPath(legacyUploadsDir),
      };
    }
  } catch (error) {
    logger.error('Integrity', 'Falha ao verificar armazenamento:', error);
    checks.storage.status = 'warning';
    checks.storage.details = { error: 'Erro ao verificar diretórios de armazenamento.' };
  }

  // ── 4. Verificação de Backup ─────────────────────────────────
  try {
    const backupsDir = path.join(process.cwd(), 'data', 'backups');
    let dirExists = false;
    try {
      await fs.promises.access(backupsDir);
      dirExists = true;
    } catch {
      dirExists = false;
    }

    if (dirExists) {
      const availableBackups = await getAvailableBackups(100);
      const backupEntries = [];
      for (const entry of availableBackups) {
        let entryDate = entry.date instanceof Date && !Number.isNaN(entry.date.getTime()) ? entry.date : null;
        let entrySize = entry.size ?? 0;
        if (!entryDate) {
          try {
            const fileStat = await fs.promises.stat(path.join(backupsDir, entry.filename));
            entryDate = fileStat.mtime;
            if (!entrySize) entrySize = fileStat.size;
          } catch {
            // Fallback seguro se o arquivo sumiu ou mock não tem stat
          }
        }
        if (entryDate) {
          backupEntries.push({
            name: entry.filename,
            size: formatBytes(entrySize),
            date: entryDate.toISOString(),
          });
        }
      }
      backupEntries.sort((a, b) => new Date(b.date) - new Date(a.date));

      const lastBackup = backupEntries.length > 0 ? backupEntries[0] : null;

      checks.backup.status = lastBackup ? 'ok' : 'warning';
      checks.backup.details = {
        totalBackups: backupEntries.length,
        lastBackup: lastBackup ? {
          name: lastBackup.name,
          size: lastBackup.size,
          date: lastBackup.date,
          age: formatTimeAgo(new Date(lastBackup.date)),
        } : null,
        directory: '/data/backups',
      };
    } else {
      checks.backup.status = 'warning';
      checks.backup.details = {
        message: 'Diretório de backups não encontrado',
        path: '/data/backups',
      };
    }
  } catch (error) {
    logger.error('Integrity', 'Falha ao verificar backups:', error);
    checks.backup.status = 'warning';
    checks.backup.details = { error: 'Erro ao verificar diretório de backups.' };
  }

  // ── 5. Informações do Sistema ────────────────────────────────
  checks.system.details = {
    nodeVersion: process.version,
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    uptime: formatUptime(process.uptime()),
    memoryUsage: formatBytes(process.memoryUsage().rss),
    cpuCores: os.cpus().length,
    env: process.env.NODE_ENV || 'development',
  };

  // Calcula status geral
  const statuses = Object.values(checks).map(c => c.status);
  const overallStatus = statuses.every(s => s === 'ok')
    ? 'healthy'
    : statuses.some(s => s === 'error')
      ? 'degraded'
      : 'warning';

  return res.status(200).json({
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks,
  });
}

// ── Utilitários ─────────────────────────────────────────────

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${units[i]}`;
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  return parts.join(' ') || '<1m';
}

function formatTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return 'Menos de 1 hora atrás';
  if (diffHours < 24) return `${diffHours} hora(s) atrás`;
  return `${diffDays} dia(s) atrás`;
}

export default createAdminHandler({
  name: 'Integrity',
  permission: 'Segurança',
  handlers: { GET: handleGet },
  allowedMethods: ['GET'],
  rateLimit: { max: 30, window: 60000 },
});