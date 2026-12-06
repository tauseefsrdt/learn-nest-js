import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;

  const mockRepository = {
    create: vi.fn(),
    save: vi.fn(),
    find: vi.fn(),
    findOneBy: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('creates a user successfully', async () => {
    const dto = { name: 'Tauseef', email: 'tauseef@example.com', age: 25 };
    const created = {
      id: 1,
      ...dto,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    mockRepository.create.mockReturnValue(created);
    mockRepository.save.mockResolvedValue(created);

    const result = await service.create(dto);
    expect(result).toEqual(created);
    expect(mockRepository.create).toHaveBeenCalledWith(dto);
    expect(mockRepository.save).toHaveBeenCalledWith(created);
  });

  it('throws ConflictException on duplicate email', async () => {
    const dto = { name: 'Tauseef', email: 'tauseef@example.com', age: 25 };
    mockRepository.create.mockReturnValue(dto);
    mockRepository.save.mockRejectedValue({
      code: 'ER_DUP_ENTRY',
      errno: 1062,
    });

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('returns all users', async () => {
    const users = [
      {
        id: 1,
        name: 'Tauseef',
        email: 'tauseef@example.com',
        age: 25,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    mockRepository.find.mockResolvedValue(users);

    expect(await service.findAll()).toEqual(users);
  });

  it('throws NotFoundException when user is not found by id', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when updating with empty body', async () => {
    await expect(service.update(1, {})).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when deleting a missing user', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove(999)).rejects.toThrow(NotFoundException);
  });
});
