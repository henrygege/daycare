'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function createAnnouncement(data: {
  title: string
  content: string
  roomId?: string
}) {
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  if (!data.title?.trim() || !data.content?.trim()) {
    throw new Error('Title and content are required')
  }

  await prisma.announcement.create({
    data: {
      title: data.title.trim(),
      content: data.content.trim(),
      roomId: data.roomId || null,
      postedByUserId: session.user.id,
    },
  })

  revalidatePath('/admin/announcements')
}

export async function deleteAnnouncement(id: string) {
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  await prisma.announcement.delete({ where: { id } })

  revalidatePath('/admin/announcements')
}
