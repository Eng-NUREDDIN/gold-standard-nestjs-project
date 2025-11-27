import { plainToInstance } from 'class-transformer';
import { IsEnum, IsNumber, IsString, IsBoolean, validateSync, IsOptional } from 'class-validator';

/**
 * Environment types
 */
enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

/**
 * Environment variables validation schema
 * Uses class-validator to ensure required environment variables are set
 */
class EnvironmentVariables {
  @IsEnum(Environment)
  @IsOptional()
  NODE_ENV: Environment = Environment.Development;

  @IsNumber()
  @IsOptional()
  PORT: number = 3000;

  @IsString()
  MONGO_URI: string;

  @IsString()
  @IsOptional()
  REDIS_URL: string = 'redis://localhost:6379';

  @IsString()
  JWT_SECRET: string;

  @IsBoolean()
  @IsOptional()
  FEATURE_GRAPHQL: boolean = false;

  @IsNumber()
  @IsOptional()
  RATE_LIMIT_TTL: number = 60;

  @IsNumber()
  @IsOptional()
  RATE_LIMIT_MAX: number = 100;

  @IsString()
  @IsOptional()
  LOG_LEVEL: string = 'info';
}

/**
 * Validates environment variables at application startup
 * Throws error if required variables are missing or invalid
 * 
 * @param config - Raw configuration object from environment
 * @returns Validated configuration
 */
export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const errorMessages = errors.map((error) => Object.values(error.constraints || {})).flat();
    throw new Error(`Config validation error: ${errorMessages.join(', ')}`);
  }

  return validatedConfig;
}
