# Backup and Restore Runbook (VPS / Docker)

This runbook covers the localLOOP backend stack: Postgres, Valkey and the
object store. Run every command from `apps/backend` of the checkout that the
stack runs from. The containers and `backups/` belong to root, so the commands
use `sudo`. Lab demo only.

## 1) Take a backup

A systemd timer runs `deploy/backup.sh` every night at 02:30. To run it now:

```bash
sudo systemctl start localloop-backend-backup.service
systemctl show localloop-backend-backup.service -p Result   # Result=success
```

Each run writes one directory and points `backups/latest` at it:

| Path in `backups/<UTC time>/` | Content |
| --- | --- |
| `postgres/localloop.dump` | `pg_dump` custom format |
| `redis/dump.rdb` | Valkey snapshot |
| `seaweedfs/seaweedfs-data.tar.gz` | object store files (`data/seaweedfs`) |
| `manifests/row-counts.txt` | rows per table at backup time |
| `manifests/SHA256SUMS` | checksums of the files above |

The run fails if `pg_restore` cannot read the dump or Valkey does not confirm
the snapshot. Runs older than 14 days are deleted. The dumps hold personal data
from the interest form: keep them readable by root only, and encrypt any copy
that leaves the host.

For a copy on another host, set `BACKUP_REMOTE_CMD` in `.env`. It runs after each
backup with `RUN_DIR` set, and a failure fails the backup.

## 2) Test a backup

```bash
sudo deploy/restore-drill.sh                     # the latest backup
sudo deploy/restore-drill.sh backups/<UTC time>  # another one
```

The drill checks the checksums, restores the dump into its own container without
network access, compares the row counts and deletes the container with its data.
It never touches the live database. A timer runs it on the first day of each
month. Record a drill with its date and result line, never with row contents.

## 3) Restore

Restoring replaces live data. Take a backup of the current state first (section
1) if the database still answers, and choose the backup **before** you do,
because `backups/latest` moves:

```bash
RUN=$(sudo readlink -f backups/latest)      # or: RUN=$PWD/backups/<UTC time>
sudo sh -c "cd '$RUN' && sha256sum -c manifests/SHA256SUMS"
sudo docker compose stop api                # stops all writes
```

Restore only what is damaged.

**Postgres**

```bash
sudo cat "$RUN/postgres/localloop.dump" | sudo docker compose exec -T postgres sh -c \
  'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --exit-on-error'
```

**Valkey**

```bash
sudo docker compose stop redis
sudo cp "$RUN/redis/dump.rdb" data/redis/dump.rdb
sudo docker compose start redis
```

**Object store** (no API route uses it)

```bash
sudo docker compose stop seaweedfs
sudo mv data/seaweedfs "data/seaweedfs.before-restore"
sudo tar -xzf "$RUN/seaweedfs/seaweedfs-data.tar.gz" -C .
sudo docker compose start seaweedfs
```

Then start the API and check it:

```bash
sudo docker compose start api
sudo docker compose ps
curl -sf http://127.0.0.1:8088/health
curl -sf http://127.0.0.1:8088/api/interest
curl -sf http://127.0.0.1:8088/api/v1/node/info
```

A dump brings back interest entries deleted after it was taken. Delete them
again with `bun run interest:delete -- <id>` (backend README, "Deleting an
interest entry").

## 4) Roll back a release

Keep the running image before every deploy, and roll back to it. Do not check out
an old tag in the live checkout: the timers run from it.

```bash
IMG=$(sudo docker inspect -f '{{.Config.Image}}' localloop-backend-api-1)
sudo docker tag "$(sudo docker inspect -f '{{.Image}}' localloop-backend-api-1)" "${IMG%%:*}:rollback"

# to roll back:
sudo docker tag "${IMG%%:*}:rollback" "$IMG"
sudo docker compose up -d --no-build --no-deps api
```

Never print the full `docker inspect` output, because it contains secrets.
Migrations only go forward. Restore a dump only if data was damaged; the backend
changelog names any release that needs a database step for a rollback.

## 5) Install the timers

The unit files contain the placeholder path `/opt/localloop-backend`. Copying
them unchanged breaks the backup. `deploy/setup.sh` rewrites the path on a new
host. On an existing one:

```bash
for u in backup.service backup.timer restore-drill.service restore-drill.timer \
         healthcheck.service healthcheck.timer alert@.service; do
  sed "s#/opt/localloop-backend#$PWD#g" "deploy/localloop-backend-$u" |
    sudo tee "/etc/systemd/system/localloop-backend-$u" >/dev/null
done
sudo systemctl daemon-reload
sudo systemctl enable --now localloop-backend-{backup,restore-drill,healthcheck}.timer
systemctl list-timers 'localloop-backend-*'
```

A failed backup or drill starts `localloop-backend-alert@.service`, which posts to
`ALERT_WEBHOOK_URL` from `.env`. Without that address, failures show only in
`systemctl --failed` and the journal. Test the message without sending it:

```bash
NOTIFY_DRY_RUN=1 deploy/notify-failure.sh test
```
