import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Strip unknown properties and coerce DTO types on every request.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Allow the Ionic client (dev server + Capacitor app) to call the API.
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? '*')
      .split(',')
      .map((o) => o.trim()),
  });

  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`QuizRush API listening on http://localhost:${port}/api`);
}

await bootstrap();
