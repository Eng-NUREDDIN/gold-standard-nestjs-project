import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';
import { CreateUserDto } from '../../core/application/dto/create-user.dto';
import { UpdateUserDto } from '../../core/application/dto/update-user.dto';
import { UserEntity } from '../../core/domain/entities/user.entity';

/**
 * Users repository
 * Implements the repository pattern for User entity
 * Handles all database operations
 */
@Injectable()
export class UsersRepository {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {}

  /**
   * Create a new user
   */
  async create(createUserDto: CreateUserDto): Promise<UserEntity> {
    // Check if user already exists
    const existingUser = await this.userModel.findOne({ email: createUserDto.email });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = new this.userModel(createUserDto);
    const savedUser = await user.save();
    return this.toEntity(savedUser);
  }

  /**
   * Find all users with pagination
   */
  async findAll(page: number = 1, limit: number = 10): Promise<{ users: UserEntity[]; total: number }> {
    const skip = (page - 1) * limit;
    
    const [users, total] = await Promise.all([
      this.userModel.find().skip(skip).limit(limit).lean(),
      this.userModel.countDocuments(),
    ]);

    return {
      users: users.map(user => this.toEntity(user)),
      total,
    };
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<UserEntity> {
    const user = await this.userModel.findById(id).lean();
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return this.toEntity(user);
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<UserEntity | null> {
    const user = await this.userModel.findOne({ email }).lean();
    return user ? this.toEntity(user) : null;
  }

  /**
   * Update user by ID
   */
  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserEntity> {
    const user = await this.userModel
      .findByIdAndUpdate(id, updateUserDto, { new: true })
      .lean();

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return this.toEntity(user);
  }

  /**
   * Delete user by ID
   */
  async delete(id: string): Promise<void> {
    const result = await this.userModel.findByIdAndDelete(id);
    if (!result) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
  }

  /**
   * Convert database model to domain entity
   */
  private toEntity(user: any): UserEntity {
    return new UserEntity(
      user._id.toString(),
      user.email,
      user.name,
      user.createdAt,
      user.updatedAt,
    );
  }
}
