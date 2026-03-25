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

export async function assignTeacherToRoom(
  userId: string,
  roomId: string
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  try {
    await prisma.roomTeacher.create({
      data: { userId, roomId },
    })
  } catch {
    return { error: 'Teacher may already be assigned to this room' }
  }

  revalidatePath('/admin/staff')
  revalidatePath('/admin/rooms')
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function removeTeacherFromRoom(
  userId: string,
  roomId: string
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  await prisma.roomTeacher.delete({
    where: { roomId_userId: { roomId, userId } },
  })

  revalidatePath('/admin/staff')
  revalidatePath('/admin/rooms')
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function deactivateStaff(_userId: string): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  // User model does not have an isActive field.
  // This is a placeholder for future implementation.
  return { error: 'Deactivation not supported: User model has no isActive field' }
}
