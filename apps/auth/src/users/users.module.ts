import { Module } from '@nestjs/common'
import { DrizzleUsersRepository, UsersRepository } from './users.repository'

@Module({
  providers: [{ provide: UsersRepository, useClass: DrizzleUsersRepository }],
  exports: [UsersRepository],
})
export class UsersModule {}
