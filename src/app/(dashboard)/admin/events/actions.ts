'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function createEvent(data: {
  title: string
  description?: string
  date: string
  roomId?: string
}) {
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  if (!data.title?.trim() || !data.date) {
    throw new Error('Title and date are required')
  }

  await prisma.event.create({
    data: {
      title: data.title.trim(),
      description: data.description?.trim() || null,
      date: new Date(data.date),
      roomId: data.roomId || null,
      postedByUserId: session.user.id,
    },
  })

  revalidatePath('/admin/events')
}

export async function deleteEvent(id: string) {
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  await prisma.event.delete({ where: { id } })

  revalidatePath('/admin/events')
}
