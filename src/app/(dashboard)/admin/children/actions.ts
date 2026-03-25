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

export async function createChild(data: {
  firstName: string
  lastName: string
  dateOfBirth: string
  roomId?: string
  allergies?: string
  medicalNotes?: string
}): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  if (!data.firstName || !data.lastName || !data.dateOfBirth) {
    return { error: 'First name, last name, and date of birth are required' }
  }

  await prisma.child.create({
    data: {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      dateOfBirth: new Date(data.dateOfBirth),
      roomId: data.roomId || null,
      allergies: data.allergies?.trim() || null,
      medicalNotes: data.medicalNotes?.trim() || null,
    },
  })

  revalidatePath('/admin/children')
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function updateChild(
  id: string,
  data: {
    firstName: string
    lastName: string
    dateOfBirth: string
    roomId?: string
    allergies?: string
    medicalNotes?: string
  }
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  if (!data.firstName || !data.lastName || !data.dateOfBirth) {
    return { error: 'First name, last name, and date of birth are required' }
  }

  await prisma.child.update({
    where: { id },
    data: {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      dateOfBirth: new Date(data.dateOfBirth),
      roomId: data.roomId || null,
      allergies: data.allergies?.trim() || null,
      medicalNotes: data.medicalNotes?.trim() || null,
    },
  })

  revalidatePath('/admin/children')
  revalidatePath(`/admin/children/${id}`)
  return { success: true }
}

export async function transferRoom(
  childId: string,
  newRoomId: string
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  await prisma.child.update({
    where: { id: childId },
    data: { roomId: newRoomId || null },
  })

  revalidatePath('/admin/children')
  revalidatePath(`/admin/children/${childId}`)
  revalidatePath('/admin/dashboard')
  return { success: true }
}

export async function deactivateChild(childId: string): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  await prisma.child.update({
    where: { id: childId },
    data: { isActive: false },
  })

  revalidatePath('/admin/children')
  revalidatePath(`/admin/children/${childId}`)
  revalidatePath('/admin/dashboard')
  return { success: true }
}
