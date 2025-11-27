import { Params } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';

/**
 * Pino logger configuration for NestJS
 * Provides structured JSON logging with request IDs
 * Integrates with Fastify for automatic request/response logging
 */
export function getPinoConfig(configService: ConfigService): Params {
  const logLevel = configService.get<string>('log.level', 'info');
  const isPretty = configService.get<boolean>('log.pretty', false);

  return {
    pinoHttp: {
      level: logLevel,
      
      // Redact sensitive fields from logs
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'req.body.password',
          'req.body.token',
          'req.body.secret',
        ],
        remove: true,
      },
      
      // Custom serializers for request and response
      serializers: {
        req: (req) => ({
          id: req.id,
          method: req.method,
          url: req.url,
          query: req.query,
          params: req.params,
          headers: {
            host: req.headers.host,
            'user-agent': req.headers['user-agent'],
            'content-type': req.headers['content-type'],
          },
          remoteAddress: req.ip,
        }),
        res: (res) => ({
          statusCode: res.statusCode,
        }),
      },
      
      // Auto-logging for requests (ignore health checks)
      autoLogging: {
        ignore: (req) => {
          // Don't log health check endpoints
          return req.url === '/health' || req.url === '/ready' || req.url === '/startup';
        },
      },
      
      // Custom log levels based on HTTP status codes
      customLogLevel: (req, res, err) => {
        if (res.statusCode >= 400 && res.statusCode < 500) {
          return 'warn';
        } else if (res.statusCode >= 500 || err) {
          return 'error';
        }
        return 'info';
      },
      
      // Pretty print for development
      transport: isPretty
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
              singleLine: false,
            },
          }
        : undefined,
    },
  };
}
