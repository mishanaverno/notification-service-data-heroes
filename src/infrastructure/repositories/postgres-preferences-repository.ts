import { PreferencesRepository } from "../../application/contracts";
import {
  NotificationPreference,
  QuietHours
} from "../../domain/types";
import { Pool } from "pg";

export class PostgresPreferencesRepository implements PreferencesRepository {
  constructor(private readonly pool: Pool) {}

  async getDefaultPreferences(): Promise<NotificationPreference[]> {
    const result = await this.pool.query<NotificationPreference>(
      `SELECT notification_type AS "notificationType", channel, enabled
       FROM default_preferences`
    );

    return result.rows;
  }

  async getUserOverrides(userId: string): Promise<NotificationPreference[]> {
    const result = await this.pool.query<NotificationPreference>(
      `SELECT notification_type AS "notificationType", channel, enabled
       FROM user_preferences
       WHERE user_id = $1`,
      [userId]
    );

    return result.rows;
  }

  async upsertUserPreferences(
    userId: string,
    preferences: NotificationPreference[]
  ): Promise<void> {
    for (const preference of preferences) {
      await this.pool.query(
        `INSERT INTO user_preferences (user_id, notification_type, channel, enabled)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, notification_type, channel) DO UPDATE
         SET enabled = EXCLUDED.enabled,
             updated_at = NOW()`,
        [
          userId,
          preference.notificationType,
          preference.channel,
          preference.enabled
        ]
      );
    }
  }

  async getQuietHours(userId: string): Promise<QuietHours | null> {
    const result = await this.pool.query<QuietHours>(
      `SELECT timezone,
              start_local_time AS "startLocalTime",
              end_local_time AS "endLocalTime"
       FROM user_quiet_hours
       WHERE user_id = $1`,
      [userId]
    );

    return result.rows[0] ?? null;
  }

  async upsertQuietHours(userId: string, quietHours: QuietHours): Promise<void> {
    await this.pool.query(
      `INSERT INTO user_quiet_hours (user_id, timezone, start_local_time, end_local_time)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE
       SET timezone = EXCLUDED.timezone,
           start_local_time = EXCLUDED.start_local_time,
           end_local_time = EXCLUDED.end_local_time,
           updated_at = NOW()`,
      [
        userId,
        quietHours.timezone,
        quietHours.startLocalTime,
        quietHours.endLocalTime
      ]
    );
  }

  async deleteQuietHours(userId: string): Promise<void> {
    await this.pool.query(`DELETE FROM user_quiet_hours WHERE user_id = $1`, [
      userId
    ]);
  }
}
