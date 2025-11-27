import { Controller, Get } from '@nestjs/common';
import {
  HealthCheckService,
  HealthCheck,
  MongooseHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

/**
 * Health check controller
 * Provides endpoints for Kubernetes liveness and readiness probes
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: MongooseHealthIndicator,
    private memory: MemoryHealthIndicator,
    private disk: DiskHealthIndicator,
  ) {}

  /**
   * Liveness probe
   * Returns 200 if application is alive
   */
  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness probe' })
  @ApiResponse({ status: 200, description: 'Application is alive' })
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024), // 150MB
      () => this.memory.checkRSS('memory_rss', 150 * 1024 * 1024), // 150MB
    ]);
  }

  /**
   * Readiness probe
   * Returns 200 if application is ready to serve traffic
   */
  @Get('/ready')
  @HealthCheck()
  @ApiOperation({ summary: 'Readiness probe' })
  @ApiResponse({ status: 200, description: 'Application is ready' })
  checkReadiness() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }

  /**
   * Startup probe
   * Returns 200 if application has started successfully
   */
  @Get('/startup')
  @HealthCheck()
  @ApiOperation({ summary: 'Startup probe' })
  @ApiResponse({ status: 200, description: 'Application has started' })
  checkStartup() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }
}
