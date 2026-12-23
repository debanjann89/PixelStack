import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import {
  EXT_TO_MIME,
  getPortfolioUploadDir,
  sanitizeFilename,
} from '@/lib/localUploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = sanitizeFilename(filename);

  if (!safeName) {
    return new NextResponse('Invalid filename', { status: 400 });
  }

  const uploadDir = getPortfolioUploadDir();
  const fullPath = path.join(uploadDir, safeName);

  // Guard against any path escape outside uploadDir
  if (!path.resolve(fullPath).startsWith(path.resolve(uploadDir) + path.sep)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  try {
    const data = await fs.readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';

    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Image not found', { status: 404 });
  }
}
