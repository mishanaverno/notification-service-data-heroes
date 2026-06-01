import {
  GlobalPolicy,
  NotificationPreference,
  QuietHours,
  UserPreferences
} from "../domain/types";

export interface PreferencesRepository {
  getDefaultPreferences(): Promise<NotificationPreference[]>;
  getUserOverrides(userId: string): Promise<NotificationPreference[]>;
  upsertUserPreferences(
    userId: string,
    preferences: NotificationPreference[]
  ): Promise<void>;
  getQuietHours(userId: string): Promise<QuietHours | null>;
  upsertQuietHours(userId: string, quietHours: QuietHours): Promise<void>;
  deleteQuietHours(userId: string): Promise<void>;
}

export interface GlobalPoliciesRepository {
  listPolicies(): Promise<GlobalPolicy[]>;
  createPolicy(policy: Omit<GlobalPolicy, "id">): Promise<GlobalPolicy>;
  deletePolicy(id: number): Promise<boolean>;
}

export interface Logger {
  info(payload: Record<string, unknown>, message?: string): void;
  error(payload: Record<string, unknown>, message?: string): void;
}

export interface UpdatePreferencesCommand {
  userId: string;
  preferences?: NotificationPreference[];
  quietHours?: QuietHours | null;
}

export interface PreferencesService {
  getUserPreferences(userId: string): Promise<UserPreferences>;
  updateUserPreferences(command: UpdatePreferencesCommand): Promise<UserPreferences>;
}

export interface GlobalPoliciesService {
  listPolicies(): Promise<GlobalPolicy[]>;
  createPolicy(policy: Omit<GlobalPolicy, "id">): Promise<GlobalPolicy>;
  deletePolicy(id: number): Promise<boolean>;
}
