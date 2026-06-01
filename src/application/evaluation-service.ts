import {
  GlobalPoliciesRepository,
  Logger,
  PreferencesService
} from "./contracts";
import { getNotificationMetadata, isChannelSupported } from "../domain/catalog";
import { appliesQuietHours, isWithinQuietHours } from "../domain/quiet-hours";
import { EvaluationInput, EvaluationResult, GlobalPolicy } from "../domain/types";

function matchesPolicy(policy: GlobalPolicy, input: EvaluationInput) {
  return (
    policy.region === input.region &&
    (policy.notificationType === null ||
      policy.notificationType === input.notificationType) &&
    (policy.channel === null || policy.channel === input.channel)
  );
}

export class NotificationEvaluationService {
  constructor(
    private readonly preferencesService: PreferencesService,
    private readonly globalPoliciesRepository: GlobalPoliciesRepository,
    private readonly logger: Logger
  ) {}

  async evaluate(input: EvaluationInput): Promise<EvaluationResult> {
    if (!isChannelSupported(input.notificationType, input.channel)) {
      return this.logDecision(input, {
        decision: "deny",
        reason: "channel_not_supported_for_type"
      });
    }

    const [userPreferences, globalPolicies] = await Promise.all([
      this.preferencesService.getUserPreferences(input.userId),
      this.globalPoliciesRepository.listPolicies()
    ]);

    const policy = globalPolicies.find((entry) => matchesPolicy(entry, input));

    if (policy) {
      return this.logDecision(input, {
        decision: "deny",
        reason: policy.reason
      });
    }

    const preference = userPreferences.preferences.find(
      (entry) =>
        entry.notificationType === input.notificationType &&
        entry.channel === input.channel
    );

    if (!preference?.enabled) {
      return this.logDecision(input, {
        decision: "deny",
        reason: "disabled_by_user_preference"
      });
    }

    const metadata = getNotificationMetadata(input.notificationType);

    if (
      appliesQuietHours(metadata.category) &&
      isWithinQuietHours(userPreferences.quietHours, input.datetime)
    ) {
      return this.logDecision(input, {
        decision: "deny",
        reason: "blocked_by_quiet_hours"
      });
    }

    return this.logDecision(input, {
      decision: "allow",
      reason: "allowed"
    });
  }

  private logDecision(
    input: EvaluationInput,
    result: EvaluationResult
  ): EvaluationResult {
    this.logger.info(
      {
        userId: input.userId,
        notificationType: input.notificationType,
        channel: input.channel,
        region: input.region,
        datetime: input.datetime,
        decision: result.decision,
        reason: result.reason
      },
      "Notification delivery evaluated"
    );

    return result;
  }
}
