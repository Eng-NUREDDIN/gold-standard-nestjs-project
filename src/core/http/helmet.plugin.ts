/* eslint-disable @typescript-eslint/no-explicit-any */
import { FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';
import { Logger } from '@nestjs/common';

/**
 * Register Helmet security middleware for Fastify
 * Configures secure HTTP headers
 * 
 * CRITICAL FIX: Disables HSTS, COOP, and Origin-Agent-Cluster in non-production
 * This prevents blank Swagger pages on HTTP-only servers (non-localhost devices)
 */
export async function registerHelmet(app: FastifyInstance) {
  const logger = new Logger('HelmetPlugin');
  const nodeEnv = process.env.NODE_ENV || 'development';
  
  let contentSecurityPolicy: any = {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  };
  
  // Disable CSP in development for Swagger
  if (nodeEnv !== 'production') {
    contentSecurityPolicy = false;
  }
  
  await app.register(helmet, {
    // Content Security Policy
    contentSecurityPolicy,

    // Cross-Origin policies
    crossOriginEmbedderPolicy: false, // Allow embedding for mobile WebView
    
    // CRITICAL: Disable COOP in non-production to avoid Chrome agent cluster conflicts
    // This prevents blank Swagger pages on HTTP servers
    crossOriginOpenerPolicy: nodeEnv === 'production' ? { policy: 'same-origin' } : false,
    
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    
    // CRITICAL: Disable Origin-Agent-Cluster header in non-production
    // Keeps site-keyed behavior uniform across dev/prod
    originAgentCluster: nodeEnv === 'production',
    
    // CRITICAL: Only enable HSTS in production
    // In non-TLS environments (HTTP), HSTS forces browsers to upgrade to HTTPS
    // This causes blank pages when server only speaks HTTP
    hsts:
      nodeEnv === 'production'
        ? {
            maxAge: 31536000, // 1 year
            includeSubDomains: true,
            preload: true,
          }
        : false,
        
    // Other security headers
    frameguard: { action: 'deny' },
    noSniff: true,
    ieNoOpen: true,
    xssFilter: true,
  });

  logger.log(`Helmet security middleware registered (env: ${nodeEnv})`);
}
