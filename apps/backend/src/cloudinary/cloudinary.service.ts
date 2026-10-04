import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'fs';
import * as path from 'path';
import { randomBytes } from 'crypto';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private isConfigured = false;
  private uploadsDir: string;

  constructor(private configService: ConfigService) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    // Define a local uploads directory fallback in the workspace
    this.uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }

    if (
      cloudName &&
      cloudName !== 'your_cloud_name' &&
      apiKey &&
      apiKey !== 'your_api_key' &&
      apiSecret &&
      apiSecret !== 'your_api_secret'
    ) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      this.isConfigured = true;
      this.logger.log('✅ Cloudinary initialized successfully.');
    } else {
      this.logger.warn(
        '⚠️ Cloudinary credentials are placeholders or not configured. Using local filesystem fallback.',
      );
    }
  }

  /**
   * Uploads a file either to Cloudinary (if configured) or to the local filesystem.
   * Returns the public URL of the uploaded asset.
   */
  async uploadFile(file: Express.Multer.File, folder = 'lensmath'): Promise<string> {
    if (this.isConfigured) {
      try {
        return await new Promise<string>((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder,
              resource_type: 'auto',
            },
            (error, result) => {
              if (error) {
                this.logger.error('Cloudinary upload failed, falling back to local storage', error);
                reject(error);
              } else {
                resolve(result?.secure_url || '');
              }
            },
          );
          uploadStream.end(file.buffer);
        });
      } catch (err) {
        // Fallback to local storage on error
        this.logger.warn('Failed uploading to Cloudinary. Saving locally...');
      }
    }

    // Local filesystem fallback
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const safeExt = allowedExts.includes(rawExt) ? rawExt : '.jpg';
    const uniqueName = `${randomBytes(16).toString('hex')}${safeExt}`;
    const filePath = path.join(this.uploadsDir, uniqueName);

    await fs.promises.writeFile(filePath, file.buffer);
    this.logger.log(`Saved file locally: ${filePath}`);

    const backendUrl = this.configService.get<string>('BACKEND_URL') || 'http://localhost:4000';
    return `${backendUrl}/api/uploads/${uniqueName}`;
  }
}
