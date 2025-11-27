import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for user response
 * Excludes sensitive fields like password
 */
export class UserResponseDto {
  @ApiProperty({
    description: 'User unique identifier',
    example: '507f1f77bcf86cd799439011',
  })
  id: string;

  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
  })
  name: string;

  @ApiProperty({
    description: 'User creation timestamp',
    example: '2025-11-27T10:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'User last update timestamp',
    example: '2025-11-27T10:00:00.000Z',
  })
  updatedAt: Date;
}
