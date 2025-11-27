import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './infrastructure/controllers/users.controller';
import { User, UserSchema } from './infrastructure/mongoose/user.schema';
import { UsersRepository } from './infrastructure/mongoose/users.repository';

/**
 * Users module following Hexagonal Architecture
 * 
 * Structure:
 * - core/domain: Business entities and rules
 * - core/application: Use cases and DTOs
 * - infrastructure: External concerns (database, controllers)
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersModule {}
