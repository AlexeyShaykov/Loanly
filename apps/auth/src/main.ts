import 'reflect-metadata'
import { existsSync } from 'node:fs'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import { AppModule } from './app.module'
import { AppConfig } from './config'

if (existsSync('../../.env')) {
  process.loadEnvFile('../../.env')
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  app.set('trust proxy', app.get(AppConfig).trustProxyHops)
  app.use(cookieParser())
  app.enableShutdownHooks()
  await app.listen(app.get(AppConfig).port)
}

void bootstrap()
