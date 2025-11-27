import { readFileSync } from 'fs';

/**
 * Application configuration loader
 * Supports both environment variables and Vault-mounted secrets
 * 
 * For production Kubernetes deployments:
 * - Secrets can be mounted as files from Vault
 * - Use VAULT_*_PATH environment variables to point to secret files
 * - Falls back to direct environment variables
 */
export default () => ({
  // Application
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  apiPrefix: 'api/v1',

  // MongoDB - support Vault-mounted secrets
  mongo: {
    uri: getSecret('MONGO_URI', 'VAULT_MONGO_URI_PATH') || 'mongodb://localhost:27017/neststarter',
  },

  // Redis - support Vault-mounted secrets
  redis: {
    url: getSecret('REDIS_URL', 'VAULT_REDIS_URL_PATH') || 'redis://localhost:6379',
  },

  // JWT Authentication
  auth: {
    jwtSecret:
      getSecret('JWT_SECRET', 'VAULT_JWT_SECRET_PATH') ||
      'please-change-me-minimum-32-characters',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // External APIs
  externalApi: {
    baseUrl: process.env.EXTERNAL_API_BASE_URL || 'https://api.example.com',
    apiKey: getSecret('EXTERNAL_API_KEY', 'VAULT_EXTERNAL_API_KEY_PATH') || '',
    timeout: parseInt(process.env.EXTERNAL_API_TIMEOUT || '10000', 10),
  },

  // Email Configuration
  email: {
    host: process.env.EMAIL_HOST || 'mail.example.com',
    port: parseInt(process.env.EMAIL_PORT || '587', 10),
    secure: process.env.EMAIL_SECURE === 'true',
    user: getSecret('EMAIL_USER', 'VAULT_EMAIL_USER_PATH') || '',
    password: getSecret('EMAIL_PASSWORD', 'VAULT_EMAIL_PASSWORD_PATH') || '',
    from: process.env.EMAIL_FROM || 'noreply@example.com',
  },

  // File Upload
  upload: {
    maxFileSize: parseInt(process.env.UPLOAD_MAX_FILE_SIZE || '5242880', 10), // 5MB
    allowedMimeTypes: (process.env.UPLOAD_ALLOWED_MIME_TYPES || 'image/jpeg,image/png').split(','),
    destination: process.env.UPLOAD_DESTINATION || './uploads',
  },

  // Rate Limiting
  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    auth: {
      ttl: parseInt(process.env.RATE_LIMIT_AUTH_TTL || '60', 10),
      max: parseInt(process.env.RATE_LIMIT_AUTH_MAX || '10', 10),
    },
  },

  // Logging
  log: {
    level: process.env.LOG_LEVEL || 'info',
    pretty: process.env.LOG_PRETTY === 'true',
  },

  // Cache
  cache: {
    ttl: parseInt(process.env.CACHE_TTL || '3600', 10),
  },

  // CORS
  cors: {
    enabled: process.env.CORS_ENABLED !== 'false',
    origins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  },
});

/**
 * Helper function to read secrets from Vault-mounted files or environment variables
 * Prioritizes file-based secrets for production Kubernetes environments
 * 
 * @param envVar - Environment variable name
 * @param vaultPathVar - Environment variable containing path to Vault-mounted secret file
 * @returns Secret value or undefined
 */
function getSecret(envVar: string, vaultPathVar?: string): string | undefined {
  // First, try to read from Vault-mounted file path
  if (vaultPathVar && process.env[vaultPathVar]) {
    try {
      const secretPath = process.env[vaultPathVar];
      return readFileSync(secretPath, 'utf8').trim();
    } catch (error) {
      console.warn(`Failed to read secret from ${vaultPathVar}:`, error.message);
    }
  }

  // Fallback to environment variable
  return process.env[envVar];
}
