import {
  GlobalPoliciesRepository,
  GlobalPoliciesService,
  Logger
} from "./contracts";
import { GlobalPolicy } from "../domain/types";

export class NotificationGlobalPoliciesService
  implements GlobalPoliciesService
{
  constructor(
    private readonly globalPoliciesRepository: GlobalPoliciesRepository,
    private readonly logger: Logger
  ) {}

  async listPolicies(): Promise<GlobalPolicy[]> {
    return this.globalPoliciesRepository.listPolicies();
  }

  async createPolicy(policy: Omit<GlobalPolicy, "id">): Promise<GlobalPolicy> {
    const createdPolicy = await this.globalPoliciesRepository.createPolicy(policy);

    this.logger.info(
      {
        policy: createdPolicy
      },
      "Global policy created or reused"
    );

    return createdPolicy;
  }

  async deletePolicy(id: number): Promise<boolean> {
    const deleted = await this.globalPoliciesRepository.deletePolicy(id);

    if (deleted) {
      this.logger.info({ policyId: id }, "Global policy deleted");
    }

    return deleted;
  }
}
