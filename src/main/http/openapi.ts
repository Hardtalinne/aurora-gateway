export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'aurora-gateway API',
    version: '1.0.0',
    description: 'Production-grade Node.js API Gateway for secure authentication and authorization',
  },
  servers: [{ url: '/' }],
  tags: [{ name: 'Health' }, { name: 'Auth' }, { name: 'System' }],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Liveness probe',
        responses: {
          '200': {
            description: 'Service is alive',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    service: { type: 'string', example: 'aurora-gateway' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/ready': {
      get: {
        tags: ['Health'],
        summary: 'Readiness probe',
        responses: {
          '200': {
            description: 'Service is ready',
          },
        },
      },
    },
    '/metrics': {
      get: {
        tags: ['Health'],
        summary: 'Prometheus metrics',
        responses: {
          '200': {
            description: 'Metrics exposition format',
          },
        },
      },
    },
    '/.well-known/jwks.json': {
      get: {
        tags: ['System'],
        summary: 'Get public JWKS keys',
        responses: {
          '200': {
            description: 'JWKS document',
          },
        },
      },
    },
    '/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user and issue tokens',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Token pair issued',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    accessToken: { type: 'string' },
                    refreshToken: { type: 'string' },
                  },
                },
              },
            },
          },
          '400': { description: 'Invalid input' },
          '401': { description: 'Invalid credentials' },
          '429': { description: 'Too many requests' },
        },
      },
    },
    '/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and issue a new token pair',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Token pair rotated' },
          '400': { description: 'Invalid input' },
          '401': { description: 'Invalid refresh token' },
          '429': { description: 'Too many requests' },
        },
      },
    },
    '/v1/auth/revoke': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke a refresh token',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '204': { description: 'Token revoked' },
          '400': { description: 'Invalid input' },
          '401': { description: 'Unauthorized' },
          '404': { description: 'Refresh token not found' },
        },
      },
    },
    '/v1/auth/validate': {
      get: {
        tags: ['Auth'],
        summary: 'Validate bearer token and return claims',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Token claims' },
          '400': { description: 'Invalid input' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user claims',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Current auth claims' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/v1/auth/oauth2/{provider}': {
      get: {
        tags: ['Auth'],
        summary: 'Start OAuth2 authorization flow',
        parameters: [
          {
            in: 'path',
            name: 'provider',
            required: true,
            schema: {
              type: 'string',
              enum: ['google', 'github'],
            },
          },
        ],
        responses: {
          '302': { description: 'Redirect to provider authorization URL' },
          '400': { description: 'Provider unavailable or invalid' },
        },
      },
    },
    '/v1/auth/oauth2/{provider}/callback': {
      get: {
        tags: ['Auth'],
        summary: 'Handle OAuth2 provider callback',
        parameters: [
          {
            in: 'path',
            name: 'provider',
            required: true,
            schema: {
              type: 'string',
              enum: ['google', 'github'],
            },
          },
          {
            in: 'query',
            name: 'code',
            required: true,
            schema: {
              type: 'string',
            },
          },
          {
            in: 'query',
            name: 'state',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        responses: {
          '200': { description: 'Local token pair issued' },
          '400': { description: 'Invalid callback input' },
          '401': { description: 'Invalid state or provider exchange failed' },
        },
      },
    },
    '/v1/admin/ping': {
      get: {
        tags: ['Auth'],
        summary: 'Admin-only health check',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Admin endpoint reachable' },
          '401': { description: 'Unauthorized' },
          '403': { description: 'Forbidden' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
} as const;
