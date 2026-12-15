import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import 'reflect-metadata';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

let cachedExpressApp: unknown = null;

export async function createNestApp() {
  const app = await NestFactory.create(AppModule);
  const rawCors = process.env.CORS_ORIGINS || 'http://localhost:3100,http://127.0.0.1:3100';
  const corsOrigin =
    rawCors.trim() === '*'
      ? true
      : rawCors
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);

  app.enableCors({
    origin: corsOrigin,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SHEHAB STORE — Orders Service API')
    .setDescription(
      'Student Microservice 1: Order Lifecycle, Promo Codes, Inventory Saga Integration & Order Analytics',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  return app;
}

async function bootstrap() {
  const app = await createNestApp();
  const port = Number(process.env.PORT || 3002);
  await app.listen(port);
  console.log(`[orders-service] listening on http://localhost:${port}`);
}

if (require.main === module) {
  bootstrap();
}

export default async function handler(req: unknown, res: unknown) {
  if (!cachedExpressApp) {
    const app = await createNestApp();
    await app.init();
    cachedExpressApp = app.getHttpAdapter().getInstance();
  }
  return (cachedExpressApp as (req: unknown, res: unknown) => unknown)(req, res);
}
