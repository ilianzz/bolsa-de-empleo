import { Module } from '@nestjs/common';
import { EmailController } from './email.controller';
import { EmailPort } from '../../application/ports/out/email.port';
import { NodemailerAdapter } from '../adapters/external/nodemailer.adapter';

@Module({
  controllers: [EmailController],
  providers: [{ provide: EmailPort, useClass: NodemailerAdapter }],
  exports: [EmailPort],
})
export class EmailModule {}
