# Backup & Restore Runbook (VPS / Docker)

**Generated:** 2025-12-24. **Corrected 2026-08-14:** the object-storage
service was renamed from `minio` to `seaweedfs` (with a `storage-proxy`
nginx front end) at some point after this runbook was written; Section 3
and 4.3 below referenced the old `minio` service/path name and would have
failed if followed literally. Fixed after being caught by an actual drill
run — the drill record is kept in the project's internal ledger
(`ops/ledger/evidence/pilot-readiness-2026-08-14/` in the localLOOP monorepo,
formerly the local-only `localloop-agent` repository; not published).

This runbook covers backups for the localLOOP backend stack (Postgres, Redis, object storage). Adjust paths if your compose file or data volumes differ.

## 0) Preconditions
- Access to the VPS host running Docker + `apps/backend/docker-compose.yml` (formerly `localloop-backend/docker-compose.yml`).
- Sufficient free disk space for snapshots.
- Backups stored off-host (recommended) or on a mounted backup volume.

## 1) Postgres Backup

### 1.1 Create a logical backup
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend
mkdir -p ./backups/postgres

docker compose exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc \
  > ./backups/postgres/localloop-$(date +%F).dump
```

### 1.2 Verify backup integrity
```bash
pg_restore -l ./backups/postgres/localloop-YYYY-MM-DD.dump | head -n 20
```

## 2) Redis Backup

Redis uses RDB/AOF persistence. For a manual snapshot (ensure `./data/redis` is mounted as a volume):

```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend
mkdir -p ./backups/redis

docker compose exec -T redis redis-cli SAVE
cp ./data/redis/dump.rdb ./backups/redis/dump-$(date +%F).rdb
```

If AOF is enabled, also back up `appendonly.aof`.

## 3) Object Storage Backup (seaweedfs)

Object storage data lives in `./data/seaweedfs` (SeaweedFS, S3-compatible;
service name in `docker-compose.yml` is `seaweedfs`, not `minio`; its S3
gateway is published on `127.0.0.1:9200`. The `storage-proxy` nginx front end
was removed on 2026-10-14).

```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend
mkdir -p ./backups/seaweedfs

tar -czf ./backups/seaweedfs/seaweedfs-data-$(date +%F).tar.gz ./data/seaweedfs
```

## 4) Restore Procedures

### 4.1 Postgres Restore (logical dump)
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend

docker compose exec -T postgres \
  pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists \
  < ./backups/postgres/localloop-YYYY-MM-DD.dump
```

A dump brings back interest entries deleted after it was taken. Delete them
again with `bun run interest:delete -- <id>` (backend README, "Deleting an
interest entry").

### 4.2 Redis Restore
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend

docker compose stop redis
cp ./backups/redis/dump-YYYY-MM-DD.rdb ./data/redis/dump.rdb
docker compose start redis
```

### 4.3 Object Storage Restore (seaweedfs)
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend

docker compose stop seaweedfs
rm -rf ./data/seaweedfs
mkdir -p ./data/seaweedfs

tar -xzf ./backups/seaweedfs/seaweedfs-data-YYYY-MM-DD.tar.gz -C ./
docker compose start seaweedfs
```

## 5) Verification Checklist
- [ ] API health check: `curl -sf http://127.0.0.1:8088/health`
- [ ] Interest list loads: `curl -sf http://127.0.0.1:8088/api/interest`
- [ ] Object storage (seaweedfs) S3 gateway reachable on `127.0.0.1:9200`

## 6) Scheduled Backup Automation

The repo now includes:
- `apps/backend/deploy/backup.sh`
- `apps/backend/deploy/localloop-backend-backup.service`
- `apps/backend/deploy/localloop-backend-backup.timer`

### 6.1 Install the systemd units
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend

sudo cp deploy/localloop-backend-backup.service /etc/systemd/system/
sudo cp deploy/localloop-backend-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now localloop-backend-backup.timer
```

### 6.2 Run a manual backup job
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend
sudo PROJECT_DIR=/home/alphin/code/MycelAI/localLOOP/apps/backend deploy/backup.sh
```

### 6.3 Inspect timer status
```bash
sudo systemctl status localloop-backend-backup.timer
sudo systemctl list-timers | grep localloop-backend-backup
```

The backup script writes timestamped directories under `./backups/` and updates `./backups/latest`.

## 7) Rollback Procedure

### 7.1 Application rollback
```bash
cd /home/alphin/code/MycelAI/localLOOP/apps/backend
git fetch origin
git checkout <previous-known-good-commit>
bun install
sudo systemctl restart localloop-backend
```

### 7.2 Database-safe rollback sequence
1. Stop incoming writes: `sudo systemctl stop localloop-backend`
2. Confirm a recent backup exists under `./backups/latest`
3. Restore Postgres, Redis, and object storage using Section 4
4. Restart the backend: `sudo systemctl start localloop-backend`
5. Run the verification checklist below before reopening traffic

### 7.3 Verification checklist after rollback
- [ ] `systemctl status localloop-backend`
- [ ] `curl -sf http://127.0.0.1:8088/health`
- [ ] `curl -sf http://127.0.0.1:8088/api/v1/node/info`
- [ ] `curl -sf http://127.0.0.1:8088/api/interest`

## 8) Recommended Next Step
- Add offsite sync for `./backups/` after each scheduled run.
