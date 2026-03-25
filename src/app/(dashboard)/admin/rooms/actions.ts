'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

async function requireAdmin(): Promise<{ error: string } | null> {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return { error: 'Unauthorized' }
  }
  return null
}

export async function createRoom(data: {
  name: string
  ageRange: string
  capacity: number
}): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  if (!data.name || !data.ageRange || !data.capacity) {
    return { error: 'All fields are required' }
  }

  await prisma.room.create({
    data: {
      name: data.name.trim(),
      ageRange: data.ageRange.trim(),
      capacity: Number(data.capacity),
    },
  })

  revalidatePath('/admin/rooms')
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function updateRoom(
  id: string,
  data: { name: string; ageRange: string; capacity: number }
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  if (!data.name || !data.ageRange || !data.capacity) {
    return { error: 'All fields are required' }
  }

  await prisma.room.update({
    where: { id },
    data: {
      name: data.name.trim(),
      ageRange: data.ageRange.trim(),
      capacity: Number(data.capacity),
    },
  })

  revalidatePath('/admin/rooms')
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function deleteRoom(id: string): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  await prisma.room.delete({ where: { id } })

  revalidatePath('/admin/rooms')
  revalidatePath('/admin/dashboard')
  return { success: true }
}
