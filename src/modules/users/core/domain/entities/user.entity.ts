/**
 * User domain entity
 * Represents core business logic and rules for a User
 * 
 * This is a pure domain model - no infrastructure dependencies
 */
export class UserEntity {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  /**
   * Domain logic: Check if user is recently created
   */
  isNewUser(): boolean {
    const daysSinceCreation = (Date.now() - this.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    return daysSinceCreation < 7;
  }

  /**
   * Domain logic: Get display name
   */
  getDisplayName(): string {
    return this.name || this.email.split('@')[0];
  }
}
