'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { sendPushToUser, sendEmail } from '@/lib/notifications'
import { checkInEmailHtml, checkOutEmailHtml } from '@/lib/email-templates'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

export async function checkInChild(childId: string): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'PARENT' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  // Verify guardianship unless ADMIN
  if (session.user.role !== 'ADMIN') {
    const guardianship = await prisma.guardianship.findUnique({
      where: { userId_childId: { userId: session.user.id, childId } },
    })
    if (!guardianship) {
      return { error: 'You are not linked to this child' }
    }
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

  revalidatePath('/parent/dashboard')

  // Notify teachers in this child's room — best-effort
  try {
    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: {
        firstName: true,
        lastName: true,
        roomId: true,
        room: {
          select: {
            roomTeachers: {
              select: { userId: true, user: { select: { email: true } } },
            },
          },
        },
      },
    })
    if (child?.room?.roomTeachers) {
      const childName = `${child.firstName} ${child.lastName}`
      const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      await Promise.all(
        child.room.roomTeachers.map(async (rt) => {
          await Promise.all([
            sendPushToUser(rt.userId, {
              title: 'Child Checked In',
              body: `${childName} has been checked in`,
              url: '/teacher/dashboard',
            }),
            sendEmail(
              rt.user.email,
              'Child Checked In',
              checkInEmailHtml(childName, time)
            ),
          ])
        })
      )
    }
  } catch (err) {
    console.error('[checkInChild] notification error', err)
  }

  return { success: true }
}

export async function checkOutChild(childId: string): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'PARENT' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  // Verify guardianship unless ADMIN
  if (session.user.role !== 'ADMIN') {
    const guardianship = await prisma.guardianship.findUnique({
      where: { userId_childId: { userId: session.user.id, childId } },
    })
    if (!guardianship) {
      return { error: 'You are not linked to this child' }
    }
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

  revalidatePath('/parent/dashboard')

  // Notify teachers in this child's room — best-effort
  try {
    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: {
        firstName: true,
        lastName: true,
        roomId: true,
        room: {
          select: {
            roomTeachers: {
              select: { userId: true, user: { select: { email: true } } },
            },
          },
        },
      },
    })
    if (child?.room?.roomTeachers) {
      const childName = `${child.firstName} ${child.lastName}`
      const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      await Promise.all(
        child.room.roomTeachers.map(async (rt) => {
          await Promise.all([
            sendPushToUser(rt.userId, {
              title: 'Child Checked Out',
              body: `${childName} has been checked out`,
              url: '/teacher/dashboard',
            }),
            sendEmail(
              rt.user.email,
              'Child Checked Out',
              checkOutEmailHtml(childName, time)
            ),
          ])
        })
      )
    }
  } catch (err) {
    console.error('[checkOutChild] notification error', err)
  }

  return { success: true }
}
