import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    bodyParser: false,
  });

  // Bounded JSON/form payloads allow administrator-supplied knowledge text
  // while keeping request memory use capped.
  app.use(json({ limit: '3mb' }));
  app.use(urlencoded({ extended: true, limit: '3mb' }));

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
