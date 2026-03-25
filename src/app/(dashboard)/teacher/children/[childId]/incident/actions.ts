'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import type { Severity } from '@prisma/client'
import { sendNotificationToUser } from '@/lib/notifications'
import { incidentEmailHtml } from '@/lib/email-templates'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

export async function createIncidentReport(
  childId: string,
  data: {
    description: string
    severity: string
    date: string
  }
): Promise<ActionResult> {
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    return { error: 'Unauthorized' }
  }

  if (!data.description?.trim()) {
    return { error: 'Description is required' }
  }

  const validSeverities: Severity[] = ['LOW', 'MEDIUM', 'HIGH']
  if (!validSeverities.includes(data.severity as Severity)) {
    return { error: 'Invalid severity' }
  }

  if (!data.date) {
    return { error: 'Date is required' }
  }

  await prisma.incidentReport.create({
    data: {
      childId,
      description: data.description.trim(),
      severity: data.severity as Severity,
      date: new Date(data.date),
      reportedByUserId: session.user.id,
    },
  })

  revalidatePath(`/teacher/children/${childId}/incident`)
  revalidatePath(`/teacher/children/${childId}`)
  revalidatePath(`/parent/children/${childId}`)

  // Notify parents and admins — best-effort
  try {
    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: {
        firstName: true,
        lastName: true,
        guardianships: {
          select: { userId: true, user: { select: { email: true } } },
        },
      },
    })
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN' },
      select: { id: true, email: true },
    })

    if (child) {
      const childName = `${child.firstName} ${child.lastName}`
      const severity = data.severity
      const description = data.description.trim()
      const emailHtml = incidentEmailHtml(childName, severity, description)

      const parentNotifications = child.guardianships.map((g) =>
        sendNotificationToUser(g.userId, {
          email: {
            to: g.user.email,
            subject: `Incident Report Filed — ${childName}`,
            html: emailHtml,
          },
          push: {
            title: 'Incident Report Filed',
            body: `An incident report (${severity}) has been filed for ${childName}`,
            url: `/parent/children/${childId}`,
          },
        })
      )

      const adminNotifications = admins.map((admin) =>
        sendNotificationToUser(admin.id, {
          email: {
            to: admin.email,
            subject: `Incident Report Filed — ${childName}`,
            html: emailHtml,
          },
          push: {
            title: 'Incident Report Filed',
            body: `An incident report (${severity}) has been filed for ${childName}`,
            url: `/admin/children/${childId}`,
          },
        })
      )

      await Promise.all([...parentNotifications, ...adminNotifications])
    }
  } catch (err) {
    console.error('[createIncidentReport] notification error', err)
  }

  return { success: true }
}
