'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import type { Mood } from '@prisma/client'
import { sendNotificationToUser } from '@/lib/notifications'
import { dailyReportEmailHtml } from '@/lib/email-templates'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

export async function saveReport(
  childId: string,
  data: {
    mood: string
    mealsEaten?: string
    napDuration?: number
    diaperChanges?: number
    activities?: string
    notes?: string
  }
): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  const validMoods: Mood[] = ['HAPPY', 'NEUTRAL', 'SAD', 'FUSSY']
  if (!validMoods.includes(data.mood as Mood)) {
    return { error: 'Invalid mood value' }
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  await prisma.dailyReport.upsert({
    where: { childId_date: { childId, date: today } },
    create: {
      childId,
      date: today,
      mood: data.mood as Mood,
      mealsEaten: data.mealsEaten?.trim() || null,
      napDuration: data.napDuration ?? null,
      diaperChanges: data.diaperChanges ?? null,
      activities: data.activities?.trim() || null,
      notes: data.notes?.trim() || null,
      postedByUserId: session.user.id,
    },
    update: {
      mood: data.mood as Mood,
      mealsEaten: data.mealsEaten?.trim() || null,
      napDuration: data.napDuration ?? null,
      diaperChanges: data.diaperChanges ?? null,
      activities: data.activities?.trim() || null,
      notes: data.notes?.trim() || null,
      postedByUserId: session.user.id,
    },
  })

  revalidatePath(`/teacher/children/${childId}/report`)
  revalidatePath(`/teacher/children/${childId}`)
  revalidatePath(`/parent/children/${childId}`)

  // Notify parents — best-effort
  try {
    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: {
        firstName: true,
        guardianships: {
          select: { userId: true, user: { select: { email: true } } },
        },
      },
    })
    if (child) {
      const appUrl = process.env.AUTH_URL ?? ''
      await Promise.all(
        child.guardianships.map((g) =>
          sendNotificationToUser(g.userId, {
            email: {
              to: g.user.email,
              subject: 'Daily Report Ready',
              html: dailyReportEmailHtml(child.firstName, childId, appUrl),
            },
            push: {
              title: 'Daily Report Ready',
              body: `Check ${child.firstName}'s daily report`,
              url: `/parent/children/${childId}`,
            },
          })
        )
      )
    }
  } catch (err) {
    console.error('[saveReport] notification error', err)
  }

  return { success: true }
}
