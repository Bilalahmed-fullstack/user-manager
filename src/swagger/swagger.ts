const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'User Data API',
    version: '1.0.0',
    description: 'Express.js API with advanced caching, rate limiting, and asynchronous processing',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
    {
      url: '/',
      description: 'Current server',
    },
  ],
  components: {
    schemas: {
      User: {
        type: 'object',
        required: ['id', 'name', 'email'],
        properties: {
          id: {
            type: 'integer',
            description: 'User ID',
            example: 1,
          },
          name: {
            type: 'string',
            description: 'User name',
            example: 'John Doe',
          },
          email: {
            type: 'string',
            format: 'email',
            description: 'User email',
            example: 'john@example.com',
          },
        },
      },
      ApiResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          data: {
            type: 'object',
          },
          error: {
            type: 'string',
          },
          message: {
            type: 'string',
          },
        },
      },
      CacheStatus: {
        type: 'object',
        properties: {
          cacheSize: {
            type: 'integer',
            description: 'Current number of items in cache',
          },
          hits: {
            type: 'integer',
            description: 'Total cache hits',
          },
          misses: {
            type: 'integer',
            description: 'Total cache misses',
          },
          hitRate: {
            type: 'number',
            description: 'Cache hit rate percentage',
          },
          averageResponseTime: {
            type: 'number',
            description: 'Average response time in milliseconds',
          },
        },
      },
      CreateUserRequest: {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: {
            type: 'string',
            example: 'John Doe',
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com',
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: false,
          },
          error: {
            type: 'string',
            example: 'Error message',
          },
          retryAfter: {
            type: 'integer',
            description: 'Seconds to wait before retrying (for rate limit errors)',
          },
        },
      },
      HealthStatus: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['healthy', 'degraded', 'unhealthy'],
            description: 'Overall system health status',
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            description: 'Current timestamp',
          },
          uptime: {
            type: 'integer',
            description: 'Server uptime in seconds',
          },
          service: {
            type: 'object',
            properties: {
              api: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
              },
              cache: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
              },
              database: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
              },
            },
          },
          system: {
            type: 'object',
            properties: {
              memory: {
                type: 'object',
                properties: {
                  used: { type: 'integer', description: 'Used memory in MB' },
                  total: { type: 'integer', description: 'Total memory in MB' },
                  percentage: { type: 'number', description: 'Memory usage percentage' },
                },
              },
              nodeVersion: { type: 'string', description: 'Node.js version' },
              platform: { type: 'string', description: 'Operating system platform' },
            },
          },
          cache: {
            type: 'object',
            properties: {
              size: { type: 'integer', description: 'Current cache size' },
              hits: { type: 'integer', description: 'Total cache hits' },
              misses: { type: 'integer', description: 'Total cache misses' },
              hitRate: { type: 'number', description: 'Cache hit rate percentage' },
            },
          },
          issues: {
            type: 'array',
            items: { type: 'string' },
            description: 'List of detected issues (if any)',
          },
        },
      },
    },
  },
  paths: {
    '/api/v1/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get user by ID',
        description:
          'Retrieve user data by ID. Returns cached data if available, otherwise fetches from database.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'integer',
              minimum: 1,
            },
            description: 'User ID',
            example: 1,
          },
        ],
        responses: {
          '200': {
            description: 'User retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiResponse' },
                    {
                      type: 'object',
                      properties: {
                        data: {
                          $ref: '#/components/schemas/User',
                        },
                      },
                    },
                  ],
                },
                example: {
                  success: true,
                  message: 'User with ID 1 retrieved successfully',
                  data: {
                    id: 1,
                    name: 'John Doe',
                    email: 'john@example.com',
                  },
                },
              },
            },
          },
          '404': {
            description: 'User not found',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
                example: {
                  success: false,
                  error: 'User with ID 999 was not found. Please verify the user ID and try again.',
                },
              },
            },
          },
          '429': {
            description: 'Rate limit exceeded',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
                example: {
                  success: false,
                  error: 'Too many requests. Please wait 30 seconds before trying again.',
                  retryAfter: 30,
                  message: 'Too many requests. Please wait 30 seconds before trying again.',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/users': {
      post: {
        tags: ['Users'],
        summary: 'Create a new user',
        description: 'Create a new user and add it to the mock database and cache.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/CreateUserRequest',
              },
              example: {
                name: 'Jane Smith',
                email: 'jane@example.com',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'User created successfully',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiResponse' },
                    {
                      type: 'object',
                      properties: {
                        data: {
                          $ref: '#/components/schemas/User',
                        },
                      },
                    },
                  ],
                },
                example: {
                  success: true,
                  message: 'User created successfully',
                  data: {
                    id: 4,
                    name: 'Jane Smith',
                    email: 'jane@example.com',
                  },
                },
              },
            },
          },
          '400': {
            description: 'Validation error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
                example: {
                  success: false,
                  error:
                    'Please provide a valid email address in the correct format (e.g., user@example.com).',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/cache-status': {
      get: {
        tags: ['Cache'],
        summary: 'Get cache statistics',
        description:
          'Returns current cache statistics including size, hits, misses, and performance metrics.',
        responses: {
          '200': {
            description: 'Cache status retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiResponse' },
                    {
                      type: 'object',
                      properties: {
                        data: {
                          $ref: '#/components/schemas/CacheStatus',
                        },
                      },
                    },
                  ],
                },
                example: {
                  success: true,
                  message: 'Cache statistics retrieved successfully',
                  data: {
                    cacheSize: 3,
                    hits: 15,
                    misses: 5,
                    hitRate: 75.0,
                    averageResponseTime: 2.5,
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/cache': {
      delete: {
        tags: ['Cache'],
        summary: 'Clear the cache',
        description: 'Clears all entries from the in-memory cache and resets statistics.',
        responses: {
          '200': {
            description: 'Cache cleared successfully',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ApiResponse',
                },
                example: {
                  success: true,
                  message: 'Cache cleared successfully',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/health': {
      get: {
        tags: ['Health'],
        summary: 'System health check',
        description:
          'Returns comprehensive system health status including service status, system metrics, cache statistics, and uptime.',
        responses: {
          '200': {
            description: 'Health status retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiResponse' },
                    {
                      type: 'object',
                      properties: {
                        data: {
                          $ref: '#/components/schemas/HealthStatus',
                        },
                      },
                    },
                  ],
                },
                example: {
                  success: true,
                  message: 'All systems operational',
                  data: {
                    status: 'healthy',
                    timestamp: '2024-01-15T10:30:45.123Z',
                    uptime: 3600,
                    service: {
                      api: 'operational',
                      cache: 'operational',
                      database: 'operational',
                    },
                    system: {
                      memory: {
                        used: 150,
                        total: 512,
                        percentage: 29.3,
                      },
                      nodeVersion: 'v20.11.0',
                      platform: 'darwin',
                    },
                    cache: {
                      size: 3,
                      hits: 15,
                      misses: 5,
                      hitRate: 75.0,
                    },
                  },
                },
              },
            },
          },
          '503': {
            description: 'System is unhealthy',
            content: {
              'application/json': {
                schema: {
                  allOf: [
                    { $ref: '#/components/schemas/ApiResponse' },
                    {
                      type: 'object',
                      properties: {
                        data: {
                          $ref: '#/components/schemas/HealthStatus',
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
        },
      },
    },
  },
};

export const swaggerSpec = swaggerDefinition;
