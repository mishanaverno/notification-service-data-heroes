const baseOpenApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Notification Preferences Service API",
    version: "1.0.0",
    description:
      "API for managing notification preferences, quiet hours, and evaluating whether a notification can be sent."
  },
  tags: [
    { name: "Health" },
    { name: "Preferences" },
    { name: "Evaluation" }
  ],
  components: {
    schemas: {
      NotificationPreference: {
        type: "object",
        required: ["notificationType", "channel", "enabled"],
        properties: {
          notificationType: {
            type: "string",
            enum: [
              "transactional_email",
              "transactional_sms",
              "transactional_push",
              "marketing_email",
              "marketing_sms",
              "marketing_push"
            ]
          },
          channel: {
            type: "string",
            enum: ["email", "sms", "push"]
          },
          enabled: {
            type: "boolean"
          }
        }
      },
      QuietHours: {
        type: "object",
        required: ["timezone", "startLocalTime", "endLocalTime"],
        properties: {
          timezone: {
            type: "string",
            example: "Europe/Moscow"
          },
          startLocalTime: {
            type: "string",
            example: "22:00"
          },
          endLocalTime: {
            type: "string",
            example: "08:00"
          }
        }
      },
      UserPreferencesResponse: {
        type: "object",
        required: ["userId", "preferences", "quietHours"],
        properties: {
          userId: {
            type: "string",
            example: "user-1"
          },
          preferences: {
            type: "array",
            items: {
              $ref: "#/components/schemas/NotificationPreference"
            }
          },
          quietHours: {
            oneOf: [
              { $ref: "#/components/schemas/QuietHours" },
              { type: "null" }
            ]
          }
        }
      },
      UpdatePreferencesRequest: {
        type: "object",
        properties: {
          preferences: {
            type: "array",
            items: {
              $ref: "#/components/schemas/NotificationPreference"
            }
          },
          quietHours: {
            oneOf: [
              { $ref: "#/components/schemas/QuietHours" },
              { type: "null" }
            ]
          }
        },
        example: {
          preferences: [
            {
              notificationType: "marketing_email",
              channel: "email",
              enabled: true
            }
          ],
          quietHours: {
            timezone: "Europe/Moscow",
            startLocalTime: "22:00",
            endLocalTime: "08:00"
          }
        }
      },
      EvaluateRequest: {
        type: "object",
        required: ["userId", "notificationType", "channel", "region", "datetime"],
        properties: {
          userId: {
            type: "string",
            example: "user-1"
          },
          notificationType: {
            type: "string",
            enum: [
              "transactional_email",
              "transactional_sms",
              "transactional_push",
              "marketing_email",
              "marketing_sms",
              "marketing_push"
            ]
          },
          channel: {
            type: "string",
            enum: ["email", "sms", "push"]
          },
          region: {
            type: "string",
            enum: ["EU", "US", "CIS", "OTHER"]
          },
          datetime: {
            type: "string",
            format: "date-time",
            example: "2026-05-21T21:30:00Z"
          }
        }
      },
      EvaluateResponse: {
        type: "object",
        required: ["decision", "reason"],
        properties: {
          decision: {
            type: "string",
            enum: ["allow", "deny"]
          },
          reason: {
            type: "string",
            enum: [
              "allowed",
              "blocked_by_global_policy",
              "disabled_by_user_preference",
              "blocked_by_quiet_hours",
              "channel_not_supported_for_type"
            ]
          }
        }
      },
      ValidationError: {
        type: "object",
        properties: {
          message: {
            type: "string",
            example: "Validation failed"
          },
          details: {
            type: "array",
            items: {
              type: "object"
            }
          }
        }
      }
    }
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Liveness probe",
        responses: {
          "200": {
            description: "Service is alive"
          }
        }
      }
    },
    "/ready": {
      get: {
        tags: ["Health"],
        summary: "Readiness probe",
        responses: {
          "200": {
            description: "Service is ready to serve requests"
          },
          "503": {
            description: "Dependencies are unavailable"
          }
        }
      }
    },
    "/users/{id}/preferences": {
      get: {
        tags: ["Preferences"],
        summary: "Get user preferences",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        responses: {
          "200": {
            description: "Merged user preferences",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UserPreferencesResponse"
                }
              }
            }
          }
        }
      },
      post: {
        tags: ["Preferences"],
        summary: "Update user preferences and quiet hours",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: {
              type: "string"
            }
          }
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/UpdatePreferencesRequest"
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Updated user preferences",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UserPreferencesResponse"
                }
              }
            }
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ValidationError"
                }
              }
            }
          }
        }
      }
    },
    "/evaluate": {
      post: {
        tags: ["Evaluation"],
        summary: "Evaluate whether a notification can be sent",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EvaluateRequest"
              }
            }
          }
        },
        responses: {
          "200": {
            description: "Evaluation result",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/EvaluateResponse"
                }
              }
            }
          },
          "400": {
            description: "Validation error",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ValidationError"
                }
              }
            }
          }
        }
      }
    }
  }
} as const;

export function buildOpenApiDocument(baseUrl: string) {
  return {
    ...baseOpenApiDocument,
    servers: [
      {
        url: baseUrl
      }
    ]
  };
}
