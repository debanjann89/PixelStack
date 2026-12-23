import { NextRequest, NextResponse } from 'next/server';
import { saveUploadedImageFile } from '@/lib/localUploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('files').filter((entry): entry is File => entry instanceof File);
    const singleFile = formData.get('file');
    if (singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json({ error: 'No image files provided.' }, { status: 400 });
    }

    const uploaded: Array<{ url: string; filename: string }> = [];
    for (const file of files) {
      const saved = await saveUploadedImageFile(file);
      uploaded.push(saved);
    }

    return NextResponse.json({
      success: true,
      urls: uploaded.map((u) => u.url),
      files: uploaded,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save image locally.';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
