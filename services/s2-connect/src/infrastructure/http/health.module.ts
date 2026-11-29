import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { RabbitConsumer } from '../adapters/messaging/rabbit.consumer';
import { EmailModule } from './email.module';

@Module({
  imports: [EmailModule],
  controllers: [HealthController],
  providers: [RabbitConsumer],
})
export class HealthModule {}
