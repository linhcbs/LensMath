import { Controller, Get, Param, Res, NotFoundException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

@Controller('uploads')
export class UploadsController {
  private readonly logger = new Logger(UploadsController.name);
  private uploadsDir = path.resolve(process.cwd(), 'uploads');

  @Get(':filename')
  async serveFile(@Param('filename') filename: string, @Res() res: Response) {
    // Only allow alphanumeric hex/uuid filenames with whitelisted image extensions
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|gif|webp)$/i.test(filename)) {
      throw new NotFoundException('Tệp tin không tồn tại');
    }

    const filePath = path.resolve(this.uploadsDir, filename);

    // Strict directory containment check to prevent path traversal
    if (!filePath.startsWith(this.uploadsDir + path.sep)) {
      throw new NotFoundException('Tệp tin không tồn tại');
    }

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Tệp tin không tồn tại');
    }

    const ext = path.extname(filename).toLowerCase();
    const contentTypeMap: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
    };

    const contentType = contentTypeMap[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }
}
