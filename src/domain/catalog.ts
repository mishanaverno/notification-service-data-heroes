import { Channel, DeliveryCategory, NotificationType } from "./types";

const notificationCatalog: Record<
  NotificationType,
  { channel: Channel; category: DeliveryCategory }
> = {
  transactional_email: { channel: "email", category: "transactional" },
  transactional_sms: { channel: "sms", category: "transactional" },
  transactional_push: { channel: "push", category: "transactional" },
  marketing_email: { channel: "email", category: "marketing" },
  marketing_sms: { channel: "sms", category: "marketing" },
  marketing_push: { channel: "push", category: "marketing" }
};

export function getNotificationMetadata(notificationType: NotificationType) {
  return notificationCatalog[notificationType];
}

export function isChannelSupported(
  notificationType: NotificationType,
  channel: Channel
) {
  return getNotificationMetadata(notificationType).channel === channel;
}
