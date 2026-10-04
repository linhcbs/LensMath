import { Test, TestingModule } from '@nestjs/testing';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@lensmath/db';

describe('PostsController', () => {
  let controller: PostsController;
  let postsService: any;
  let cloudinaryService: any;

  beforeEach(async () => {
    postsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      registerView: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    cloudinaryService = {
      uploadFile: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PostsController],
      providers: [
        { provide: PostsService, useValue: postsService },
        { provide: CloudinaryService, useValue: cloudinaryService },
      ],
    }).compile();

    controller = module.get<PostsController>(PostsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate create to postsService with user id from req', async () => {
    const req = { user: { id: 'u1' } };
    const dto: any = { title: 'Post' };
    postsService.create.mockResolvedValue({ id: 'p1' });

    const result = await controller.create(req, dto);

    expect(postsService.create).toHaveBeenCalledWith('u1', dto);
    expect(result).toEqual({ id: 'p1' });
  });

  it('should upload image file and return url', async () => {
    const mockFile = {
      mimetype: 'image/png',
      size: 1024 * 1024,
    } as Express.Multer.File;
    cloudinaryService.uploadFile.mockResolvedValue('https://cloud.com/img.png');

    const result = await controller.uploadFile(mockFile);

    expect(cloudinaryService.uploadFile).toHaveBeenCalledWith(mockFile);
    expect(result).toEqual({ url: 'https://cloud.com/img.png' });
  });

  it('should throw BadRequestException if upload file is missing', async () => {
    await expect(controller.uploadFile(null as any)).rejects.toThrow(BadRequestException);
  });

  it('should throw BadRequestException if file is not an image', async () => {
    const mockFile = {
      mimetype: 'application/pdf',
      size: 1024,
    } as Express.Multer.File;

    await expect(controller.uploadFile(mockFile)).rejects.toThrow('Chỉ cho phép tải lên tệp tin hình ảnh');
  });

  it('should throw BadRequestException if file size exceeds 3MB', async () => {
    const mockFile = {
      mimetype: 'image/jpeg',
      size: 4 * 1024 * 1024,
    } as Express.Multer.File;

    await expect(controller.uploadFile(mockFile)).rejects.toThrow('Kích thước ảnh tối đa là 3MB');
  });

  it('should delegate findAll to postsService', async () => {
    postsService.findAll.mockResolvedValue({ posts: [], meta: {} });
    const req = { user: { id: 'u1', role: UserRole.MEMBER } };

    const result = await controller.findAll(req, 'tag1', undefined, 'author1');

    expect(postsService.findAll).toHaveBeenCalledWith(
      {
        tag: 'tag1',
        tags: undefined,
        authorId: 'author1',
        status: undefined,
        search: undefined,
        page: undefined,
        limit: undefined,
        sortBy: undefined,
      },
      'u1',
      UserRole.MEMBER,
    );
    expect(result).toEqual({ posts: [], meta: {} });
  });

  it('should delegate findOne to postsService', async () => {
    postsService.findOne.mockResolvedValue({ id: 'p1' });
    const req = { user: { id: 'u1', role: UserRole.MEMBER } };

    const result = await controller.findOne('p1', req);

    expect(postsService.findOne).toHaveBeenCalledWith('p1', 'u1', UserRole.MEMBER);
    expect(result).toEqual({ id: 'p1' });
  });

  it('should delegate registerView to postsService', async () => {
    const req = { user: { id: 'u1' } };
    postsService.registerView.mockResolvedValue({ incremented: true });

    const result = await controller.registerView('p1', req);

    expect(postsService.registerView).toHaveBeenCalledWith('p1', 'u1');
    expect(result).toEqual({ incremented: true });
  });

  it('should delegate update to postsService', async () => {
    const req = { user: { id: 'u1', role: UserRole.MEMBER } };
    const dto: any = { title: 'Updated' };
    postsService.update.mockResolvedValue({ id: 'p1', title: 'Updated' });

    const result = await controller.update('p1', req, dto);

    expect(postsService.update).toHaveBeenCalledWith('p1', 'u1', UserRole.MEMBER, dto);
    expect(result).toEqual({ id: 'p1', title: 'Updated' });
  });

  it('should delegate remove to postsService', async () => {
    const req = { user: { id: 'u1', role: UserRole.MEMBER } };
    postsService.remove.mockResolvedValue({ message: 'ok' });

    const result = await controller.remove('p1', req);

    expect(postsService.remove).toHaveBeenCalledWith('p1', 'u1', UserRole.MEMBER);
    expect(result).toEqual({ message: 'ok' });
  });
});
