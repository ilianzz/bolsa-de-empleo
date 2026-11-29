import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { ConvocatoriasAdminController } from './convocatorias-admin.controller';
import { ConvocatoriasAdminService, poolProvider } from './convocatorias-admin.service';

@Module({
  controllers: [ConvocatoriasAdminController],
  providers: [
    {
      provide: poolProvider,
      useFactory: () => {
        const connectionString = process.env.POSTGRES_URL;
        if (!connectionString) {
          throw new Error('POSTGRES_URL es obligatorio para la API administrativa de convocatorias');
        }
        return new Pool({
          connectionString,
          max: 5,
          options: '-c default_transaction_read_only=on',
        });
      },
    },
    {
      provide: ConvocatoriasAdminService,
      useFactory: (pool: Pool) => new ConvocatoriasAdminService(pool),
      inject: [poolProvider],
    },
  ],
})
export class ConvocatoriasAdminModule {}
