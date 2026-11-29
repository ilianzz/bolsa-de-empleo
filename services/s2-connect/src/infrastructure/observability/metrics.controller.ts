import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';

@Controller()
export class MetricsController {
  @Get('metrics')
  async metrics(@Res() res: Response) {
    try {
      const client = await import('prom-client');
      // Default metrics ya colectadas en main.ts via collectDefaultMetrics
      res.setHeader('Content-Type', client.register.contentType);
      res.send(await client.register.metrics());
    } catch {
      res.setHeader('Content-Type', 'text/plain');
      res.send('# Prometheus prom-client not installed – add to package.json\n');
    }
  }
}
