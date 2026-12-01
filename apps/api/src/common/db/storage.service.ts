import * as fs from 'fs';
import * as path from 'path';
import { Injectable } from '@nestjs/common';
import { getDb, nowUtc, uuid } from './database';

export const UPLOAD_DIR = path.resolve(__dirname, '../../../uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Types for the extensions this service is handed. The browser's `mimetype` is
 * used when a request carries one; bytes the server generated (the demo car
 * photos, the e-KYC pack's photo) arrive as a buffer and an extension, and
 * still need the right Content-Type when `/uploads/<key>` serves them.
 */
const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

@Injectable()
export class StorageService {
  async save(file: Express.Multer.File): Promise<string> {
    const ext = path.extname(file.originalname || '') || '.bin';
    return await this.saveBuffer(file.buffer, ext, file.mimetype);
  }

  /**
   * Store bytes the server produced rather than bytes a user uploaded — the
   * photo inside an offline e-KYC pack, for instance. Same `/uploads/<uuid>.<ext>`
   * URL either way.
   *
   * The row in `uploaded_files` is the copy of record: the deployed container's
   * disk is replaced on every release, so a file that lived only there was gone
   * by the next deploy and every photo the owner had uploaded started 500ing.
   * The disk write stays as a local cache and a convenience for development,
   * and a read-only or full disk must not fail an upload that Postgres accepted.
   */
  async saveBuffer(buffer: Buffer, ext: string, contentType?: string): Promise<string> {
    const key = `${uuid()}${ext || '.bin'}`;
    try {
      fs.writeFileSync(path.join(UPLOAD_DIR, key), buffer);
    } catch {
      /* the database row below is what actually serves the file */
    }
    const type =
      contentType || MIME_BY_EXT[(ext || '').toLowerCase()] || 'application/octet-stream';
    await getDb('fleet')
      .prepare('INSERT INTO uploaded_files (key, content_type, bytes, created_at) VALUES (?, ?, ?, ?)')
      .run(key, type, buffer, nowUtc());
    return `/uploads/${key}`;
  }
}
