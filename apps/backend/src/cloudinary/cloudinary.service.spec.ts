import { Test, TestingModule } from '@nestjs/testing';
import { CloudinaryService } from './cloudinary.service';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';

describe('CloudinaryService', () => {
  let service: CloudinaryService;
  let configService: any;

  beforeEach(async () => {
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'CLOUDINARY_CLOUD_NAME') return 'your_cloud_name'; // triggers fallback
        if (key === 'CLOUDINARY_API_KEY') return 'your_api_key';
        if (key === 'CLOUDINARY_API_SECRET') return 'your_api_secret';
        if (key === 'BACKEND_URL') return 'http://localhost:4000';
        return null;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CloudinaryService,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<CloudinaryService>(CloudinaryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadFile fallback', () => {
    it('should save file locally when cloudinary credentials are placeholders', async () => {
      const mockFile = {
        originalname: 'test-image.png',
        buffer: Buffer.from('fake-image-data'),
      } as Express.Multer.File;

      jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined as any);

      const url = await service.uploadFile(mockFile);

      expect(fs.promises.writeFile).toHaveBeenCalled();
      expect(url).toMatch(/^http:\/\/localhost:4000\/api\/uploads\/[a-f0-9]+\.png$/);
    });
  });
});
