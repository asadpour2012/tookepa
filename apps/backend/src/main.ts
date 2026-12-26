import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // CORS — برای اتصال فرانت (localhost:3001) به بک‌اند (localhost:3000)
  // در production، دامنه واقعی (tookepa.ir) جایگزین می‌شود
  app.enableCors({
    origin: [
      'http://localhost:3001',
      'http://127.0.0.1:3100',
      'http://localhost:3000',
      'https://tookepa.ir',
      'https://www.tookepa.ir',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Assistant-Attachment-Token', 'X-Assistant-Conversation-Id'],
  });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
