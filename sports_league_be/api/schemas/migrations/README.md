Migration: 20251209_move_season
=================================

Purpose:
- Move season-level start/end and transfer-window flags out of `league` and into a dedicated `season` table.
- Centralize system date into `app_state`.

Files:
- `20251209_move_season.sql` — the forward migration altering `league` and `season` schema.
- `20251209_rollback.sql` — best-effort rollback that re-adds `start_*`/`end_*` columns and repopulates from `season`.

How to apply:
1. Back up your database (mysqldump). Example:
   ```powershell
   docker exec -i sports_league_db mysqldump -uuser -ppassword sports_league > sports_league_backup_before_migration.sql
   ```
2. Run the migration inside the DB container:
   ```powershell
   docker cp .\sports_league_be\api\schemas\migrations\20251209_move_season.sql sports_league_db:/tmp/20251209_move_season.sql
   docker exec -i sports_league_db sh -c "mysql -uuser -ppassword sports_league < /tmp/20251209_move_season.sql"
   ```

How to rollback (if necessary):
1. Copy and run the rollback script:
   ```powershell
   docker cp .\sports_league_be\api\schemas\migrations\20251209_rollback.sql sports_league_db:/tmp/20251209_rollback.sql
   docker exec -i sports_league_db sh -c "mysql -uuser -ppassword sports_league < /tmp/20251209_rollback.sql"
   ```

Notes:
- The forward migration assumes seed data will create `season` rows and `app_state` entries.
- The rollback attempts to restore league columns and populate them from `season`; validate results before relying on it.
