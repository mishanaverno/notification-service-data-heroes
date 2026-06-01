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
}
