import { DateTime, IANAZone } from "luxon";
import { z } from "zod";
import {
  channels,
  notificationTypes,
  regions
} from "../domain/types";
import { isChannelSupported } from "../domain/catalog";

const localTimePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const preferenceSchema = z
  .object({
    notificationType: z.enum(notificationTypes),
    channel: z.enum(channels),
    enabled: z.boolean()
  })
  .superRefine((value, ctx) => {
    if (!isChannelSupported(value.notificationType, value.channel)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "channel must match the notification type"
      });
    }
  });

export const quietHoursSchema = z
  .object({
    timezone: z.string().min(1),
    startLocalTime: z.string().regex(localTimePattern),
    endLocalTime: z.string().regex(localTimePattern)
  })
  .superRefine((value, ctx) => {
    if (!IANAZone.isValidZone(value.timezone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "timezone must be a valid IANA timezone"
      });
    }
  });

export const updatePreferencesSchema = z.object({
  preferences: z.array(preferenceSchema).optional(),
  quietHours: quietHoursSchema.nullable().optional()
});

export const evaluationSchema = z
  .object({
    userId: z.string().min(1),
    notificationType: z.enum(notificationTypes),
    channel: z.enum(channels),
    region: z.enum(regions),
    datetime: z.string()
  })
  .superRefine((value, ctx) => {
    if (!DateTime.fromISO(value.datetime, { zone: "utc" }).isValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "datetime must be a valid ISO-8601 value"
      });
    }
  });

export const globalPolicySchema = z
  .object({
    notificationType: z.enum(notificationTypes).nullable(),
    channel: z.enum(channels).nullable(),
    region: z.enum(regions),
    action: z.literal("deny"),
    reason: z.enum([
      "blocked_by_global_policy",
      "disabled_by_user_preference",
      "blocked_by_quiet_hours",
      "channel_not_supported_for_type"
    ])
  })
  .superRefine((value, ctx) => {
    if (value.notificationType && value.channel) {
      if (!isChannelSupported(value.notificationType, value.channel)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "channel must match the notification type"
        });
      }
    }
  });

export const globalPolicyIdSchema = z.object({
  id: z.coerce.number().int().positive()
});
