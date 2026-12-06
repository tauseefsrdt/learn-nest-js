import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      const user = this.usersRepository.create(createUserDto);
      return await this.usersRepository.save(user);
    } catch (error) {
      this.handleDatabaseError(error, 'Failed to create user');
    }
  }

  async findAll(): Promise<User[]> {
    try {
      return await this.usersRepository.find({
        order: { id: 'ASC' },
      });
    } catch (error) {
      this.handleDatabaseError(error, 'Failed to fetch users');
    }
  }

  async findOne(id: number): Promise<User> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('User ID must be a positive integer');
    }

    const user = await this.usersRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('User ID must be a positive integer');
    }

    if (Object.keys(updateUserDto).length === 0) {
      throw new BadRequestException(
        'At least one field (name, email, or age) must be provided to update',
      );
    }

    try {
      const result = await this.usersRepository.update(id, updateUserDto);
      if (result.affected === 0) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      return await this.findOne(id);
    } catch (error) {
      this.handleDatabaseError(error, `Failed to update user with ID ${id}`);
    }
  }

  async remove(id: number): Promise<{ message: string; deletedId: number }> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('User ID must be a positive integer');
    }

    try {
      const result = await this.usersRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      return {
        message: `User with ID ${id} deleted successfully`,
        deletedId: id,
      };
    } catch (error) {
      this.handleDatabaseError(error, `Failed to delete user with ID ${id}`);
    }
  }

  private handleDatabaseError(error: unknown, fallbackMessage: string): never {
    if (error instanceof HttpException) {
      throw error;
    }

    const dbError = error as { code?: string; errno?: number };
    if (dbError?.code === 'ER_DUP_ENTRY' || dbError?.errno === 1062) {
      throw new ConflictException('A user with this email already exists');
    }

    throw new InternalServerErrorException(fallbackMessage);
  }
}
