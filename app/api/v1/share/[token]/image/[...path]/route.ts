import { prisma } from '@/prisma/client';
import fs from 'fs';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import path from 'path';
import { cookies } from 'next/headers';
import * as S3 from '@aws-sdk/client-s3';
import { s3Client } from '@/app/api/v1/storage/lib/s3Client';
import { isValidShareAuth } from '@/utils/crypto';
import { attachmentHeaders, findAttachment, isImageMimeType } from '@/utils/fileAccess';
import { isInStorage } from '@/utils/storage';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string; path: string[] }> },
) {
  const { token, path: pathSegmentsArr } = await params;
  const cookieStore = await cookies();

  // Validate if the share token exists
  const share = await prisma.share.findUnique({
    where: { id: token },
  });

  if (!share) {
    return Response.json({ error: 'Invalid share token' }, { status: 401 });
  }

  // Check expiration
  if (share.expiresAt && new Date() > share.expiresAt) {
    return Response.json({ error: 'Share link expired' }, { status: 403 });
  }

  // Check password protection
  if (share.password && !isValidShareAuth(cookieStore.get(`share_auth_${token}`)?.value, share)) {
    return Response.json({ error: 'Password required' }, { status: 403 });
  }

  // The token outlives access changes (a password or expiry added later, deletion), so shared
  // caches (CDN/proxy) must never keep copies that would bypass them: browser-only caching.
  const cacheControl = share.password || share.expiresAt
    ? 'private, no-store'
    : 'private, max-age=3600';

  const pathSegments = pathSegmentsArr.join('/');
  const pathsToTry = [pathSegments, '/' + pathSegments];

  // Validate if image belongs to shared entity
  let actualFilePath: string | null = null;

  if (share.entityType === 'NOTE') {
    const note = await prisma.note.findFirst({
      where: {
        id: share.entityId,
        OR: [
          { imageUrl: { in: pathsToTry } },
          { pictures: { some: { imageUrl: { in: pathsToTry } } } },
          { attachments: { some: { fileUrl: { in: pathsToTry } } } },
        ],
      },
      include: {
        pictures: { where: { imageUrl: { in: pathsToTry } } },
        attachments: { where: { fileUrl: { in: pathsToTry } } },
      },
    });

    if (note) {
      if (note.imageUrl && pathsToTry.includes(note.imageUrl)) {
        actualFilePath = note.imageUrl;
      } else if (note.pictures.length > 0) {
        actualFilePath = note.pictures[0].imageUrl;
      } else if (note.attachments.length > 0) {
        actualFilePath = note.attachments[0].fileUrl;
      }
    }
  } else {
    const board = await prisma.board.findFirst({
      where: {
        id: share.entityId,
        OR: [
          { imageUrl: { in: pathsToTry } },
          {
            notes: {
              some: {
                OR: [
                  { imageUrl: { in: pathsToTry } },
                  { pictures: { some: { imageUrl: { in: pathsToTry } } } },
                  { attachments: { some: { fileUrl: { in: pathsToTry } } } },
                ],
              },
            },
          },
        ],
      },
      include: {
        notes: {
          where: {
            OR: [
              { imageUrl: { in: pathsToTry } },
              { pictures: { some: { imageUrl: { in: pathsToTry } } } },
              { attachments: { some: { fileUrl: { in: pathsToTry } } } },
            ],
          },
          include: {
            pictures: { where: { imageUrl: { in: pathsToTry } } },
            attachments: { where: { fileUrl: { in: pathsToTry } } },
          },
        },
      },
    });

    if (board) {
      if (board.imageUrl && pathsToTry.includes(board.imageUrl)) {
        actualFilePath = board.imageUrl;
      } else if (board.notes.length > 0) {
        const note = board.notes[0];
        if (note.imageUrl && pathsToTry.includes(note.imageUrl)) {
          actualFilePath = note.imageUrl;
        } else if (note.pictures.length > 0) {
          actualFilePath = note.pictures[0].imageUrl;
        } else if (note.attachments.length > 0) {
          actualFilePath = note.attachments[0].fileUrl;
        }
      }
    }
  }

  if (!actualFilePath) {
    const creator = share.sharedBy
      ? await prisma.user.findFirst({
          where: { id: share.sharedBy, profileImage: { in: pathsToTry } },
          select: { profileImage: true },
        })
      : null;
    actualFilePath = creator?.profileImage ?? null;
  }

  if (!actualFilePath) {
    return Response.json(
      { error: 'Image not found in this share' },
      { status: 404 },
    );
  }

  // S3-backed files are served directly from the bucket
  if (actualFilePath.startsWith('S3-')) {
    try {
      if (!process.env.S3_BUCKET) {
        return new Response('S3_BUCKET environment variable is not set', {
          status: 500,
        });
      }
      const command = new S3.GetObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: actualFilePath,
      });
      const response = await s3Client.send(command);
      const body = await response.Body?.transformToByteArray();
      const buffer = Buffer.from(body ?? '');

      const attachment = await findAttachment(actualFilePath);
      if (attachment && !isImageMimeType(attachment.mimeType)) {
        return new Response(buffer as BodyInit, {
          headers: { ...attachmentHeaders(attachment, buffer.length), 'Cache-Control': cacheControl },
        });
      }

      const optimizedImage = await sharp(buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp()
        .toBuffer();

      return new Response(optimizedImage as BodyInit, {
        headers: {
          'Content-Type': 'image/webp',
          'Content-Length': optimizedImage.length.toString(),
          'Cache-Control': cacheControl,
        },
      });
    } catch (error) {
      console.error('S3 retrieval error:', error);
      return new Response('Error retrieving file', { status: 500 });
    }
  }

  // SECURITY: Validate path traversal by ensuring the file is within the storage directory
  const resolvedPath = path.resolve(actualFilePath);

  // Separator-aware check: a bare startsWith also accepts sibling dirs like ./storage-other.
  if (!isInStorage(actualFilePath)) {
    console.error(
      `Security alert: Attempted path traversal for file: ${actualFilePath}`,
    );
    return Response.json({ error: 'Security violation' }, { status: 403 });
  }

  try {
    if (!fs.existsSync(resolvedPath)) {
      return new Response('File not found', { status: 404 });
    }

    const fileBuffer = fs.readFileSync(resolvedPath);

    // Non-image attachments are served as-is so the browser can open/download them
    const attachment = await findAttachment(actualFilePath);
    if (attachment && !isImageMimeType(attachment.mimeType)) {
      return new Response(fileBuffer as BodyInit, {
        headers: { ...attachmentHeaders(attachment, fileBuffer.length), 'Cache-Control': cacheControl },
      });
    }

    const optimizedImage = await sharp(fileBuffer)
      .resize({ width: 1200, withoutEnlargement: true })
      .webp()
      .toBuffer();

    return new Response(optimizedImage as BodyInit, {
      headers: {
        'Content-Type': 'image/webp',
        'Content-Length': optimizedImage.length.toString(),
        'Cache-Control': cacheControl,
      },
    });
  } catch (error) {
    console.error('Image processing error:', error);
    return new Response('Error processing image', { status: 500 });
  }
}