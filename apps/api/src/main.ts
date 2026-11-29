import dotenv from "dotenv";
import { resolve } from "node:path";
dotenv.config({ path: resolve(__dirname, "../../../.env") });
import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.getHttpAdapter().getInstance().disable("etag");
  app.use((_request: unknown, response: any, next: () => void) => {
    response.setHeader("Cache-Control", "no-store");
    next();
  });
  app.enableCors({
    origin: process.env.WEB_ORIGIN?.split(",") ?? "https://web-eight-nu-44.vercel.app",
    credentials: false,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT) || 3000);
}
void bootstrap();
