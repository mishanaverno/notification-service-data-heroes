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
    { name: "Evaluation" },
    { name: "Global Policies" }
  ],
  components: {
    schemas: {
      GlobalPolicy: {
        type: "object",
        required: ["id", "notificationType", "channel", "region", "action", "reason"],
        properties: {
          id: {
            type: "integer",
            example: 1
          },
          notificationType: {
            oneOf: [
              {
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
              { type: "null" }
            ]
          },
          channel: {
            oneOf: [
              {
                type: "string",
                enum: ["email", "sms", "push"]
              },
              { type: "null" }
            ]
          },
          region: {
            type: "string",
            enum: ["EU", "US", "CIS", "OTHER"]
          },
          action: {
            type: "string",
            enum: ["deny"]
          },
          reason: {
            type: "string",
            enum: [
              "blocked_by_global_policy",
              "disabled_by_user_preference",
              "blocked_by_quiet_hours",
              "channel_not_supported_for_type"
            ]
          }
        }
      },
      CreateGlobalPolicyRequest: {
        type: "object",
        required: ["notificationType", "channel", "region", "action", "reason"],
        properties: {
          notificationType: {
            oneOf: [
              {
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
              { type: "null" }
            ]
          },
          channel: {
            oneOf: [
              {
                type: "string",
                enum: ["email", "sms", "push"]
              },
              { type: "null" }
            ]
          },
          region: {
            type: "string",
            enum: ["EU", "US", "CIS", "OTHER"]
          },
          action: {
            type: "string",
            enum: ["deny"]
          },
          reason: {
            type: "string",
            enum: [
              "blocked_by_global_policy",
              "disabled_by_user_preference",
              "blocked_by_quiet_hours",
              "channel_not_supported_for_type"
            ]
          }
        },
        example: {
          notificationType: "marketing_sms",
          channel: "sms",
          region: "EU",
          action: "deny",
          reason: "blocked_by_global_policy"
        }
      },
      GlobalPoliciesResponse: {
        type: "object",
        required: ["items"],
        properties: {
          items: {
            type: "array",
            items: {
              $ref: "#/components/schemas/GlobalPolicy"
            }
          }
        }
      },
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
    },
    "/global-policies": {
      get: {
        tags: ["Global Policies"],
        summary: "List global policies",
        responses: {
          "200": {
            description: "Global policies list",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/GlobalPoliciesResponse"
                }
              }
            }
          }
        }
      },
      post: {
        tags: ["Global Policies"],
        summary: "Create a global policy",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CreateGlobalPolicyRequest"
              }
            }
          }
        },
        responses: {
          "201": {
            description: "Created or reused global policy",
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/GlobalPolicy"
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
    "/global-policies/{id}": {
      delete: {
        tags: ["Global Policies"],
        summary: "Delete a global policy",
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: {
              type: "integer"
            }
          }
        ],
        responses: {
          "204": {
            description: "Global policy deleted"
          },
          "404": {
            description: "Global policy not found"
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
