export const channels = ["email", "sms", "push"] as const;
export type Channel = (typeof channels)[number];

export const regions = ["EU", "US", "CIS", "OTHER"] as const;
export type Region = (typeof regions)[number];

export const notificationTypes = [
  "transactional_email",
  "transactional_sms",
  "transactional_push",
  "marketing_email",
  "marketing_sms",
  "marketing_push"
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const deliveryCategories = ["transactional", "marketing"] as const;
export type DeliveryCategory = (typeof deliveryCategories)[number];

export type Decision = "allow" | "deny";

export type DecisionReason =
  | "allowed"
  | "blocked_by_global_policy"
  | "disabled_by_user_preference"
  | "blocked_by_quiet_hours"
  | "channel_not_supported_for_type";

export interface PreferenceKey {
  notificationType: NotificationType;
  channel: Channel;
}

export interface NotificationPreference extends PreferenceKey {
  enabled: boolean;
}

export interface QuietHours {
  timezone: string;
  startLocalTime: string;
  endLocalTime: string;
}

export interface UserPreferences {
  userId: string;
  preferences: NotificationPreference[];
  quietHours: QuietHours | null;
}

export interface GlobalPolicy {
  id?: number;
  notificationType: NotificationType | null;
  channel: Channel | null;
  region: Region;
  action: "deny";
  reason: DecisionReason;
}

export interface EvaluationInput extends PreferenceKey {
  userId: string;
  region: Region;
  datetime: string;
}

export interface EvaluationResult {
  decision: Decision;
  reason: DecisionReason;
}
