import { GlobalPoliciesRepository } from "../../application/contracts";
import { GlobalPolicy } from "../../domain/types";
import { Pool } from "pg";

export class PostgresGlobalPoliciesRepository
  implements GlobalPoliciesRepository
{
  constructor(private readonly pool: Pool) {}

  async listPolicies(): Promise<GlobalPolicy[]> {
    const result = await this.pool.query<GlobalPolicy>(
      `SELECT id,
              notification_type AS "notificationType",
              channel,
              region,
              action,
              reason
       FROM global_policies`
    );

    return result.rows;
  }

  async createPolicy(policy: Omit<GlobalPolicy, "id">): Promise<GlobalPolicy> {
    const result = await this.pool.query<GlobalPolicy>(
      `INSERT INTO global_policies (
         notification_type,
         channel,
         region,
         action,
         reason
       )
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (
         COALESCE(notification_type, '<<null>>'),
         COALESCE(channel, '<<null>>'),
         region,
         action,
         reason
       ) DO NOTHING
       RETURNING id,
                 notification_type AS "notificationType",
                 channel,
                 region,
                 action,
                 reason`,
      [
        policy.notificationType,
        policy.channel,
        policy.region,
        policy.action,
        policy.reason
      ]
    );

    if (result.rows[0]) {
      return result.rows[0];
    }

    const existing = await this.pool.query<GlobalPolicy>(
      `SELECT id,
              notification_type AS "notificationType",
              channel,
              region,
              action,
              reason
       FROM global_policies
       WHERE COALESCE(notification_type, '<<null>>') =
             COALESCE($1, '<<null>>')
         AND COALESCE(channel, '<<null>>') = COALESCE($2, '<<null>>')
         AND region = $3
         AND action = $4
         AND reason = $5
       LIMIT 1`,
      [
        policy.notificationType,
        policy.channel,
        policy.region,
        policy.action,
        policy.reason
      ]
    );

    return existing.rows[0];
  }

  async deletePolicy(id: number): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM global_policies
       WHERE id = $1`,
      [id]
    );

    return (result.rowCount ?? 0) > 0;
  }
}
