import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { register } from 'prom-client';

/** Exposed at GET /api/metrics (scraped by Prometheus with metrics_path: /api/metrics). */
@Controller('metrics')
export class MetricsController {
  @Get()
  async metrics(@Res({ passthrough: false }) res: Response) {
    res.set('Content-Type', register.contentType);
    res.send(await register.metrics());
  }
}
