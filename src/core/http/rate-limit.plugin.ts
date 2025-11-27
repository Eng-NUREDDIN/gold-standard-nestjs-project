import { FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Register rate limiting middleware for Fastify
 * Protects against brute force and DDoS attacks
 */
export async function registerRateLimit(app: FastifyInstance, configService: ConfigService) {
  const logger = new Logger('RateLimitPlugin');

  const ttl = configService.get<number>('rateLimit.ttl', 60);
  const max = configService.get<number>('rateLimit.max', 100);

  await app.register(rateLimit, {
    global: true,
    max,
    timeWindow: ttl * 1000, // Convert to milliseconds
    cache: 10000, // Maximum number of cached clients
    allowList: ['127.0.0.1'], // Whitelist localhost
    redis: undefined, // Can be configured with Redis store for distributed rate limiting
    skipOnError: false,
    errorResponseBuilder: (req, context) => {
      return {
        statusCode: 429,
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again in ${Math.ceil(context.ttl / 1000)} seconds.`,
        expiresIn: Math.ceil(context.ttl / 1000),
      };
    },
  });

  logger.log(`Rate limiting enabled: ${max} requests per ${ttl} seconds`);
}

/**
 * Custom rate limit configurations for specific routes
 * Usage: In your controller, apply these configs to specific routes
 */
export const strictRateLimit = {
  max: 10,
  timeWindow: 60000, // 1 minute
};

export const authRateLimit = {
  max: 5,
  timeWindow: 60000, // 1 minute for auth endpoints (login, register, etc.)
};
