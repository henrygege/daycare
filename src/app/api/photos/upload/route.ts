import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { r2 } from '@/lib/r2'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import { NextRequest, NextResponse } from 'next/server'

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export async function POST(request: NextRequest) {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const childId = formData.get('childId') as string | null
  const caption = formData.get('caption') as string | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  if (!childId) {
    return NextResponse.json({ error: 'childId is required' }, { status: 400 })
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: 'Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.' },
      { status: 400 }
    )
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File size exceeds 5MB limit.' },
      { status: 400 }
    )
  }

  const child = await prisma.child.findUnique({ where: { id: childId } })
  if (!child) {
    return NextResponse.json({ error: 'Child not found' }, { status: 404 })
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const originalFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const key = `photos/${childId}/${Date.now()}-${originalFilename}`

  await r2.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
      Body: buffer,
      ContentType: file.type,
    })
  )

  const url = `${process.env.R2_PUBLIC_URL}/${key}`

  const photo = await prisma.photo.create({
    data: {
      childId,
      url,
      caption: caption || null,
      uploadedByUserId: session.user.id,
    },
  })

  return NextResponse.json({
    success: true,
    photo: {
      id: photo.id,
      url: photo.url,
      caption: photo.caption,
    },
  })
}
