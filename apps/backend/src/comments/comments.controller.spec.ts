import { Test, TestingModule } from '@nestjs/testing';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';
import { UserRole } from '@lensmath/db';

describe('CommentsController', () => {
  let controller: CommentsController;
  let commentsService: any;

  beforeEach(async () => {
    commentsService = {
      findByPost: jest.fn(),
      create: jest.fn(),
      remove: jest.fn(),
      vote: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CommentsController],
      providers: [{ provide: CommentsService, useValue: commentsService }],
    }).compile();

    controller = module.get<CommentsController>(CommentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate findByPost to commentsService', async () => {
    const req = { user: { id: 'u1' } };
    commentsService.findByPost.mockResolvedValue([]);

    const result = await controller.findByPost('p1', req);

    expect(commentsService.findByPost).toHaveBeenCalledWith('p1', 'u1');
    expect(result).toEqual([]);
  });

  it('should delegate create to commentsService', async () => {
    const req = { user: { id: 'u1' } };
    const dto = { postId: 'p1', content: 'comment' };
    commentsService.create.mockResolvedValue({ id: 'c1' });

    const result = await controller.create(req, dto);

    expect(commentsService.create).toHaveBeenCalledWith('u1', dto);
    expect(result).toEqual({ id: 'c1' });
  });

  it('should delegate remove to commentsService', async () => {
    const req = { user: { id: 'u1', role: UserRole.MEMBER } };
    commentsService.remove.mockResolvedValue({ id: 'c1' });

    const result = await controller.remove('c1', req);

    expect(commentsService.remove).toHaveBeenCalledWith('c1', 'u1', UserRole.MEMBER);
    expect(result).toEqual({ id: 'c1' });
  });

  it('should delegate vote to commentsService', async () => {
    const req = { user: { id: 'u1' } };
    commentsService.vote.mockResolvedValue({ voted: true, value: 1 });

    const result = await controller.vote('c1', req, { value: 1 });

    expect(commentsService.vote).toHaveBeenCalledWith('c1', 'u1', 1);
    expect(result).toEqual({ voted: true, value: 1 });
  });
});
