import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import { AppError } from './errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsRoot = path.resolve(__dirname, '..', '..', 'uploads');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const diskStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const targetDir = path.join(uploadsRoot, year, month);
    fs.mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename(_req, file, cb) {
    const ext = MIME_TO_EXT[file.mimetype] || '.bin';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const storage = process.env.VERCEL === '1' ? multer.memoryStorage() : diskStorage;

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new AppError(
        'Unsupported attachment format. Allowed types: JPEG, PNG, WebP.',
        400,
        'INVALID_FILE_TYPE'
      )
    );
  }
  return cb(null, true);
}

const maxUploadMb = Number.parseInt(process.env.MAX_UPLOAD_MB || '5', 10) || 5;

export const uploadEvidence = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024,
    files: 3,
  },
});

export async function persistEvidence(file) {
  if (process.env.VERCEL === '1') {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new AppError(
        'Evidence storage is not configured on Vercel (missing BLOB_READ_WRITE_TOKEN).',
        503,
        'UPLOAD_STORAGE_UNCONFIGURED'
      );
    }
    const { put } = await import('@vercel/blob');
    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const ext = MIME_TO_EXT[file.mimetype];
    const blob = await put(
      `evidence/${year}/${month}/${crypto.randomUUID()}${ext}`,
      file.buffer,
      {
        access: 'public',
        contentType: file.mimetype,
      }
    );
    return blob.url;
  }

  return getRelativeUploadUrl(file.path);
}

export function getRelativeUploadUrl(absoluteFilePath) {
  const rel = path.relative(uploadsRoot, absoluteFilePath).replace(/\\/g, '/');
  return `/uploads/${rel}`;
}
