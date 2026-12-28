import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ChildProfileService } from './child-profile.service.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

describe('ChildProfileService', () => {
  const parentId = 'parent-1';
  const record = {
    id: 'child-1',
    parentId,
    name: 'Child One',
    birthYear: new Date().getFullYear() - 12,
    band: 'BAND_11_14',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
  };

  let create: ReturnType<typeof vi.fn>;
  let where: ReturnType<typeof vi.fn>;
  let service: ChildProfileService;

  beforeEach(() => {
    create = vi.fn(async () => record);
    where = vi.fn();
    const prisma = {
      orm: {
        public: {
          ChildProfile: { create, where },
        },
      },
    } as unknown as PrismaService;
    service = new ChildProfileService(prisma);
  });

  it('persists a child profile with the authenticated parent and localized consent evidence', async () => {
    const result = await service.create({
      parentId,
      name: '  Child One  ',
      birthYear: record.birthYear,
      band: 'BAND_11_14',
      consentAccepted: true,
      locale: 'fa',
    });

    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      parentId,
      name: 'Child One',
      birthYear: record.birthYear,
      band: 'BAND_11_14',
      consentText: expect.stringContaining('والد'),
      consentAt: expect.any(Date),
    }));
    expect(result).toMatchObject({
      id: 'child-1',
      parentId,
      name: 'Child One',
      band: 'BAND_11_14',
    });
  });

  it('rejects profile creation without explicit parent consent', async () => {
    await expect(service.create({
      parentId,
      name: 'Child One',
      birthYear: record.birthYear,
      band: 'BAND_11_14',
      consentAccepted: false,
      locale: 'en',
    })).rejects.toBeInstanceOf(BadRequestException);

    expect(create).not.toHaveBeenCalled();
  });

  it('rejects birth years outside the supported child age range', async () => {
    await expect(service.create({
      parentId,
      name: 'Child One',
      birthYear: 1900,
      band: 'BAND_11_14',
      consentAccepted: true,
      locale: 'en',
    })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a birth year that does not match the selected age band', async () => {
    await expect(service.create({
      parentId,
      name: 'Child One',
      birthYear: new Date().getFullYear() - 17,
      band: 'BAND_7_10',
      consentAccepted: true,
      locale: 'en',
    })).rejects.toBeInstanceOf(BadRequestException);

    expect(create).not.toHaveBeenCalled();
  });

  it('lists profiles using the authenticated parent as the ownership filter', async () => {
    const all = vi.fn(async () => [record]);
    const orderBy = vi.fn(() => ({ all }));
    where.mockReturnValue({ orderBy });

    const result = await service.findAll(parentId);

    expect(where).toHaveBeenCalledWith({ parentId });
    expect(orderBy).toHaveBeenCalled();
    expect(result).toHaveLength(1);
    expect(result[0].parentId).toBe(parentId);
  });

  it('conceals profiles that do not belong to the authenticated parent', async () => {
    const first = vi.fn(async () => null);
    where.mockReturnValue({ first });

    await expect(service.findOne('child-from-another-parent', parentId))
      .rejects.toBeInstanceOf(NotFoundException);

    expect(where).toHaveBeenCalledWith({ id: 'child-from-another-parent', parentId });
  });
});
