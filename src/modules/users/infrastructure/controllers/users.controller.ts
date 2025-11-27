import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { I18n, I18nContext } from 'nestjs-i18n';
import { UsersRepository } from '../mongoose/users.repository';
import { CreateUserDto } from '../../core/application/dto/create-user.dto';
import { UpdateUserDto } from '../../core/application/dto/update-user.dto';
import { UserResponseDto } from '../../core/application/dto/user-response.dto';
import { createPaginatedResponse, normalizePaginationParams } from '@core/common/pagination';

/**
 * Users controller
 * Handles HTTP requests for user management
 * Demonstrates i18n integration and hexagonal architecture
 */
@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersRepository: UsersRepository) {}

  /**
   * Create a new user
   */
  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async create(
    @Body() createUserDto: CreateUserDto,
    @I18n() i18n: I18nContext,
  ): Promise<{ message: string; data: UserResponseDto }> {
    const user = await this.usersRepository.create(createUserDto);
    
    return {
      message: await i18n.t('users.user.created'),
      data: this.toResponseDto(user),
    };
  }

  /**
   * Get all users with pagination
   */
  @Get()
  @ApiOperation({ summary: 'Get all users with pagination' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
    type: [UserResponseDto],
  })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const { page: normalizedPage, limit: normalizedLimit } = normalizePaginationParams({
      page,
      limit,
    });

    const { users, total } = await this.usersRepository.findAll(
      normalizedPage,
      normalizedLimit,
    );

    const userDtos = users.map(user => this.toResponseDto(user));

    return createPaginatedResponse(userDtos, total, normalizedPage, normalizedLimit);
  }

  /**
   * Get user by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiParam({ name: 'id', description: 'User ID', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(@Param('id') id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    return this.toResponseDto(user);
  }

  /**
   * Update user by ID
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update user by ID' })
  @ApiParam({ name: 'id', description: 'User ID', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @I18n() i18n: I18nContext,
  ): Promise<{ message: string; data: UserResponseDto }> {
    const user = await this.usersRepository.update(id, updateUserDto);
    
    return {
      message: await i18n.t('users.user.updated'),
      data: this.toResponseDto(user),
    };
  }

  /**
   * Delete user by ID
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user by ID' })
  @ApiParam({ name: 'id', description: 'User ID', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.usersRepository.delete(id);
  }

  /**
   * Convert domain entity to response DTO
   */
  private toResponseDto(user: any): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
