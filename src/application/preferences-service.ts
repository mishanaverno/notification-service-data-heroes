import {
  Logger,
  PreferencesRepository,
  PreferencesService,
  UpdatePreferencesCommand
} from "./contracts";
import {
  NotificationPreference,
  PreferenceKey,
  UserPreferences
} from "../domain/types";

function preferenceMapKey(key: PreferenceKey) {
  return `${key.notificationType}:${key.channel}`;
}

function mergePreferences(
  defaults: NotificationPreference[],
  overrides: NotificationPreference[]
) {
  const merged = new Map<string, NotificationPreference>();

  for (const preference of defaults) {
    merged.set(preferenceMapKey(preference), preference);
  }

  for (const preference of overrides) {
    merged.set(preferenceMapKey(preference), preference);
  }

  return [...merged.values()].sort((left, right) =>
    preferenceMapKey(left).localeCompare(preferenceMapKey(right))
  );
}

export class NotificationPreferencesService implements PreferencesService {
  constructor(
    private readonly preferencesRepository: PreferencesRepository,
    private readonly logger: Logger
  ) {}

  async getUserPreferences(userId: string): Promise<UserPreferences> {
    const [defaults, overrides, quietHours] = await Promise.all([
      this.preferencesRepository.getDefaultPreferences(),
      this.preferencesRepository.getUserOverrides(userId),
      this.preferencesRepository.getQuietHours(userId)
    ]);

    return {
      userId,
      preferences: mergePreferences(defaults, overrides),
      quietHours
    };
  }

  async updateUserPreferences(
    command: UpdatePreferencesCommand
  ): Promise<UserPreferences> {
    if (command.preferences?.length) {
      await this.preferencesRepository.upsertUserPreferences(
        command.userId,
        command.preferences
      );

      this.logger.info(
        {
          userId: command.userId,
          preferences: command.preferences
        },
        "User preferences updated"
      );
    }

    if (command.quietHours) {
      await this.preferencesRepository.upsertQuietHours(
        command.userId,
        command.quietHours
      );

      this.logger.info(
        {
          userId: command.userId,
          quietHours: command.quietHours
        },
        "Quiet hours updated"
      );
    }

    if (command.quietHours === null) {
      await this.preferencesRepository.deleteQuietHours(command.userId);

      this.logger.info(
        {
          userId: command.userId
        },
        "Quiet hours cleared"
      );
    }

    return this.getUserPreferences(command.userId);
  }
}
