import { Test, TestingModule } from '@nestjs/testing';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { CategoriesService } from '../../src/categories/categories.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

const category = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  name: 'Food',
  type: 'EXPENSE',
  icon: 'restaurant',
  userId: 'u1',
  isSystem: false,
  isArchived: false,
  ...overrides,
});

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: {
    category: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    transaction: { count: jest.Mock; updateMany: jest.Mock };
    budget: {
      count: jest.Mock;
      findMany: jest.Mock;
      updateMany: jest.Mock;
      deleteMany: jest.Mock;
    };
    recurringRule: { count: jest.Mock; updateMany: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      category: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      transaction: {
        count: jest.fn().mockResolvedValue(0),
        updateMany: jest.fn(),
      },
      budget: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn(),
        deleteMany: jest.fn(),
      },
      recurringRule: {
        count: jest.fn().mockResolvedValue(0),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn((callback: (tx: unknown) => unknown) =>
        Promise.resolve(callback(prisma)),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a category successfully', async () => {
      const dto = { name: 'Food', type: 'EXPENSE', icon: 'restaurant' };
      prisma.category.create.mockResolvedValue(category(dto));

      const result = await service.create('u1', dto);

      expect(prisma.category.create).toHaveBeenCalledWith({
        data: { ...dto, userId: 'u1' },
      });
      expect(result).toEqual(expect.objectContaining(dto));
    });
  });

  describe('findAll', () => {
    it('hides archived categories by default', async () => {
      prisma.category.findMany.mockResolvedValue([category()]);

      await service.findAll('u1');

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1', isArchived: false },
        orderBy: [{ isArchived: 'asc' }, { name: 'asc' }],
      });
    });

    it('includes archived categories when asked', async () => {
      prisma.category.findMany.mockResolvedValue([]);

      await service.findAll('u1', true);

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { userId: 'u1' },
        orderBy: [{ isArchived: 'asc' }, { name: 'asc' }],
      });
    });
  });

  describe('findOne', () => {
    it('returns the category when it belongs to the user', async () => {
      prisma.category.findUnique.mockResolvedValue(category());

      await expect(service.findOne('u1', 'c1')).resolves.toEqual(
        expect.objectContaining({ id: 'c1' }),
      );
    });

    it('throws when the category belongs to another user', async () => {
      prisma.category.findUnique.mockResolvedValue(
        category({ userId: 'other' }),
      );

      await expect(service.findOne('u1', 'c1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('archives a system category', async () => {
      prisma.category.findUnique.mockResolvedValue(
        category({ isSystem: true }),
      );
      prisma.category.update.mockResolvedValue(
        category({ isSystem: true, isArchived: true }),
      );

      await service.update('u1', 'c1', { isArchived: true });

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: 'c1' },
        data: { isArchived: true },
      });
    });

    it('refuses to rename a system category', async () => {
      prisma.category.findUnique.mockResolvedValue(
        category({ isSystem: true }),
      );

      await expect(service.update('u1', 'c1', { name: 'X' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.category.update).not.toHaveBeenCalled();
    });

    it('renames a user category', async () => {
      prisma.category.findUnique.mockResolvedValue(category());
      prisma.category.update.mockResolvedValue(category({ name: 'Groceries' }));

      await service.update('u1', 'c1', { name: 'Groceries' });

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: 'c1' },
        data: { name: 'Groceries' },
      });
    });
  });

  describe('remove', () => {
    it('deletes an unused user category', async () => {
      prisma.category.findUnique.mockResolvedValue(category());

      const result = await service.remove('u1', 'c1');

      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: 'c1' },
      });
      expect(result).toEqual({
        deleted: true,
        reassignedTransactions: 0,
        reassignedBudgets: 0,
        droppedBudgets: 0,
      });
    });

    it('refuses to delete a system category', async () => {
      prisma.category.findUnique.mockResolvedValue(
        category({ isSystem: true }),
      );

      await expect(service.remove('u1', 'c1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('answers 409 with the usage counts when the category is in use', async () => {
      prisma.category.findUnique.mockResolvedValue(category());
      prisma.transaction.count.mockResolvedValue(12);
      prisma.budget.count.mockResolvedValue(2);

      await expect(service.remove('u1', 'c1')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('moves transactions and keeps the target budget on a month clash', async () => {
      prisma.category.findUnique
        .mockResolvedValueOnce(category())
        .mockResolvedValueOnce(category({ id: 'c2', name: 'Groceries' }));
      prisma.transaction.count.mockResolvedValue(3);
      prisma.budget.count.mockResolvedValue(2);
      prisma.transaction.updateMany.mockResolvedValue({ count: 3 });
      prisma.budget.findMany
        .mockResolvedValueOnce([
          { id: 'b1', month: 12, year: 2026 },
          { id: 'b2', month: 11, year: 2026 },
        ])
        .mockResolvedValueOnce([{ month: 12, year: 2026 }]);

      const result = await service.remove('u1', 'c1', 'c2');

      expect(prisma.transaction.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', categoryId: 'c1' },
        data: { categoryId: 'c2' },
      });
      expect(prisma.budget.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['b2'] } },
        data: { categoryId: 'c2' },
      });
      expect(prisma.budget.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: ['b1'] } },
      });
      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: 'c1' },
      });
      expect(result).toEqual({
        deleted: true,
        reassignedTransactions: 3,
        reassignedBudgets: 1,
        droppedBudgets: 1,
      });
    });

    it('treats a category referenced only by recurring rules as in use', async () => {
      prisma.category.findUnique.mockResolvedValue(category());
      prisma.recurringRule.count.mockResolvedValue(2);

      await expect(service.remove('u1', 'c1')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('moves recurring rules to the replacement category on delete', async () => {
      prisma.category.findUnique
        .mockResolvedValueOnce(category())
        .mockResolvedValueOnce(category({ id: 'c2', name: 'Groceries' }));
      prisma.recurringRule.count.mockResolvedValue(1);
      prisma.transaction.updateMany.mockResolvedValue({ count: 0 });

      await service.remove('u1', 'c1', 'c2');

      expect(prisma.recurringRule.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u1', categoryId: 'c1' },
        data: { categoryId: 'c2' },
      });
      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: 'c1' },
      });
    });

    it('refuses to move rows into a category of another type', async () => {
      prisma.category.findUnique
        .mockResolvedValueOnce(category())
        .mockResolvedValueOnce(category({ id: 'c2', type: 'INCOME' }));
      prisma.transaction.count.mockResolvedValue(1);

      await expect(service.remove('u1', 'c1', 'c2')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('refuses to move rows into an archived category', async () => {
      prisma.category.findUnique
        .mockResolvedValueOnce(category())
        .mockResolvedValueOnce(category({ id: 'c2', isArchived: true }));
      prisma.transaction.count.mockResolvedValue(1);

      await expect(service.remove('u1', 'c1', 'c2')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
