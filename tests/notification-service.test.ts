import { describe, expect, it } from "vitest";
import {
  GlobalPoliciesRepository,
  Logger,
  PreferencesRepository
} from "../src/application/contracts";
import { NotificationEvaluationService } from "../src/application/evaluation-service";
import { NotificationGlobalPoliciesService } from "../src/application/global-policies-service";
import { NotificationPreferencesService } from "../src/application/preferences-service";
import {
  GlobalPolicy,
  NotificationPreference,
  QuietHours
} from "../src/domain/types";

class InMemoryPreferencesRepository implements PreferencesRepository {
  constructor(
    private readonly defaults: NotificationPreference[],
    private readonly overrides = new Map<string, NotificationPreference[]>(),
    private readonly quietHours = new Map<string, QuietHours>()
  ) {}

  async getDefaultPreferences(): Promise<NotificationPreference[]> {
    return this.defaults;
  }

  async getUserOverrides(userId: string): Promise<NotificationPreference[]> {
    return this.overrides.get(userId) ?? [];
  }

  async upsertUserPreferences(
    userId: string,
    preferences: NotificationPreference[]
  ): Promise<void> {
    const current = new Map(
      (this.overrides.get(userId) ?? []).map((entry) => [
        `${entry.notificationType}:${entry.channel}`,
        entry
      ])
    );

    for (const preference of preferences) {
      current.set(
        `${preference.notificationType}:${preference.channel}`,
        preference
      );
    }

    this.overrides.set(userId, [...current.values()]);
  }

  async getQuietHours(userId: string): Promise<QuietHours | null> {
    return this.quietHours.get(userId) ?? null;
  }

  async upsertQuietHours(userId: string, quietHours: QuietHours): Promise<void> {
    this.quietHours.set(userId, quietHours);
  }

  async deleteQuietHours(userId: string): Promise<void> {
    this.quietHours.delete(userId);
  }
}

class InMemoryPoliciesRepository implements GlobalPoliciesRepository {
  constructor(private readonly policies: GlobalPolicy[]) {}

  async listPolicies(): Promise<GlobalPolicy[]> {
    return this.policies;
  }

  async createPolicy(policy: Omit<GlobalPolicy, "id">): Promise<GlobalPolicy> {
    const existing = this.policies.find(
      (entry) =>
        entry.notificationType === policy.notificationType &&
        entry.channel === policy.channel &&
        entry.region === policy.region &&
        entry.action === policy.action &&
        entry.reason === policy.reason
    );

    if (existing) {
      return existing;
    }

    const created = {
      ...policy,
      id: this.policies.length + 1
    };

    this.policies.push(created);

    return created;
  }

  async deletePolicy(id: number): Promise<boolean> {
    const index = this.policies.findIndex((entry) => entry.id === id);

    if (index === -1) {
      return false;
    }

    this.policies.splice(index, 1);
    return true;
  }
}

const noopLogger: Logger = {
  info: () => undefined,
  error: () => undefined
};

const defaultPreferences: NotificationPreference[] = [
  {
    notificationType: "transactional_email",
    channel: "email",
    enabled: true
  },
  {
    notificationType: "marketing_email",
    channel: "email",
    enabled: false
  },
  {
    notificationType: "marketing_push",
    channel: "push",
    enabled: true
  },
  {
    notificationType: "marketing_sms",
    channel: "sms",
    enabled: false
  }
];

describe("notification preferences service", () => {
  it("returns default preferences for a new user", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const service = new NotificationPreferencesService(repository, noopLogger);

    const preferences = await service.getUserPreferences("user-1");

    expect(preferences.preferences).toEqual(
      expect.arrayContaining([
        {
          notificationType: "transactional_email",
          channel: "email",
          enabled: true
        },
        {
          notificationType: "marketing_email",
          channel: "email",
          enabled: false
        }
      ])
    );
  });

  it("applies user preference overrides", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const service = new NotificationPreferencesService(repository, noopLogger);

    const updated = await service.updateUserPreferences({
      userId: "user-1",
      preferences: [
        {
          notificationType: "marketing_email",
          channel: "email",
          enabled: true
        }
      ]
    });

    expect(updated.preferences).toEqual(
      expect.arrayContaining([
        {
          notificationType: "marketing_email",
          channel: "email",
          enabled: true
        },
        {
          notificationType: "transactional_email",
          channel: "email",
          enabled: true
        }
      ])
    );
  });

  it("blocks marketing notifications during quiet hours", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const preferencesService = new NotificationPreferencesService(
      repository,
      noopLogger
    );
    const evaluationService = new NotificationEvaluationService(
      preferencesService,
      new InMemoryPoliciesRepository([]),
      noopLogger
    );

    await preferencesService.updateUserPreferences({
      userId: "user-1",
      quietHours: {
        timezone: "Europe/Moscow",
        startLocalTime: "22:00",
        endLocalTime: "08:00"
      }
    });

    const result = await evaluationService.evaluate({
      userId: "user-1",
      notificationType: "marketing_push",
      channel: "push",
      region: "CIS",
      datetime: "2026-05-21T20:30:00Z"
    });

    expect(result).toEqual({
      decision: "deny",
      reason: "blocked_by_quiet_hours"
    });
  });

  it("allows transactional notifications during quiet hours", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const preferencesService = new NotificationPreferencesService(
      repository,
      noopLogger
    );
    const evaluationService = new NotificationEvaluationService(
      preferencesService,
      new InMemoryPoliciesRepository([]),
      noopLogger
    );

    await preferencesService.updateUserPreferences({
      userId: "user-1",
      quietHours: {
        timezone: "Europe/Moscow",
        startLocalTime: "22:00",
        endLocalTime: "08:00"
      }
    });

    const result = await evaluationService.evaluate({
      userId: "user-1",
      notificationType: "transactional_email",
      channel: "email",
      region: "CIS",
      datetime: "2026-05-21T20:30:00Z"
    });

    expect(result).toEqual({
      decision: "allow",
      reason: "allowed"
    });
  });

  it("respects global deny policies", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const preferencesService = new NotificationPreferencesService(
      repository,
      noopLogger
    );
    const evaluationService = new NotificationEvaluationService(
      preferencesService,
      new InMemoryPoliciesRepository([
        {
          notificationType: "marketing_sms",
          channel: "sms",
          region: "EU",
          action: "deny",
          reason: "blocked_by_global_policy"
        }
      ]),
      noopLogger
    );

    const result = await evaluationService.evaluate({
      userId: "user-1",
      notificationType: "marketing_sms",
      channel: "sms",
      region: "EU",
      datetime: "2026-05-21T09:00:00Z"
    });

    expect(result).toEqual({
      decision: "deny",
      reason: "blocked_by_global_policy"
    });
  });

  it("keeps state stable for repeated updates", async () => {
    const repository = new InMemoryPreferencesRepository(defaultPreferences);
    const service = new NotificationPreferencesService(repository, noopLogger);

    await service.updateUserPreferences({
      userId: "user-1",
      preferences: [
        {
          notificationType: "marketing_email",
          channel: "email",
          enabled: false
        }
      ]
    });

    const secondResult = await service.updateUserPreferences({
      userId: "user-1",
      preferences: [
        {
          notificationType: "marketing_email",
          channel: "email",
          enabled: false
        }
      ]
    });

    expect(
      secondResult.preferences.filter(
        (entry) =>
          entry.notificationType === "marketing_email" &&
          entry.channel === "email"
      )
    ).toEqual([
      {
        notificationType: "marketing_email",
        channel: "email",
        enabled: false
      }
    ]);
  });

  it("creates global policy idempotently", async () => {
    const repository = new InMemoryPoliciesRepository([]);
    const service = new NotificationGlobalPoliciesService(repository, noopLogger);

    const first = await service.createPolicy({
      notificationType: "marketing_sms",
      channel: "sms",
      region: "EU",
      action: "deny",
      reason: "blocked_by_global_policy"
    });

    const second = await service.createPolicy({
      notificationType: "marketing_sms",
      channel: "sms",
      region: "EU",
      action: "deny",
      reason: "blocked_by_global_policy"
    });

    expect(first.id).toBe(second.id);
    expect(await service.listPolicies()).toHaveLength(1);
  });

  it("deletes global policy by id", async () => {
    const repository = new InMemoryPoliciesRepository([
      {
        id: 1,
        notificationType: "marketing_sms",
        channel: "sms",
        region: "EU",
        action: "deny",
        reason: "blocked_by_global_policy"
      }
    ]);
    const service = new NotificationGlobalPoliciesService(repository, noopLogger);

    const deleted = await service.deletePolicy(1);

    expect(deleted).toBe(true);
    expect(await service.listPolicies()).toHaveLength(0);
  });
});
