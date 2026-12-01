import { Global, Module } from '@nestjs/common'
import { AppConfig } from '../config'
import { DatabaseService } from './database.service'

@Global()
@Module({
  providers: [AppConfig, DatabaseService],
  exports: [AppConfig, DatabaseService],
})
export class DbModule {}
