import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { UsersModule } from '../users/users.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { JwtAuthGuard } from './jwt-auth.guard'
import { PasswordService } from './password.service'
import {
  DrizzleRefreshTokensRepository,
  RefreshTokensRepository,
} from './refresh-tokens.repository'

@Module({
  imports: [JwtModule.register({}), UsersModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    JwtAuthGuard,
    { provide: RefreshTokensRepository, useClass: DrizzleRefreshTokensRepository },
  ],
})
export class AuthModule {}
