'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

export async function teacherCheckIn(childId: string): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  const existing = await prisma.attendanceRecord.findUnique({
    where: { childId_date: { childId, date: today } },
  })

  if (existing?.checkInTime) {
    return { error: 'Already checked in' }
  }

  await prisma.attendanceRecord.upsert({
    where: { childId_date: { childId, date: today } },
    create: {
      childId,
      date: today,
      checkInTime: new Date(),
      checkInByUserId: session.user.id,
    },
    update: {
      checkInTime: new Date(),
      checkInByUserId: session.user.id,
    },
  })

  revalidatePath('/teacher/dashboard')
  return { success: true }
}

export async function teacherCheckOut(childId: string): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  const existing = await prisma.attendanceRecord.findUnique({
    where: { childId_date: { childId, date: today } },
  })

  if (!existing?.checkInTime) {
    return { error: 'Child is not checked in' }
  }

  if (existing.checkOutTime) {
    return { error: 'Already checked out' }
  }

  await prisma.attendanceRecord.update({
    where: { childId_date: { childId, date: today } },
    data: {
      checkOutTime: new Date(),
      checkOutByUserId: session.user.id,
    },
  })

  revalidatePath('/teacher/dashboard')
  return { success: true }
}
