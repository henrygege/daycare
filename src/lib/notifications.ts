import webpush from 'web-push'
import { resend } from '@/lib/mail'
import { prisma } from '@/lib/prisma'

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  await resend.emails.send({
    from: 'Little Stars Daycare <noreply@littlestarsdaycare.com>',
    to,
    subject,
    html,
  })
}

export async function sendPushToUser(
  userId: string,
  payload: { title: string; body: string; url?: string }
): Promise<void> {
  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
  })

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload)
        )
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 410) {
          // Subscription expired — remove from DB
          await prisma.pushSubscription.deleteMany({
            where: { userId, endpoint: sub.endpoint },
          })
        } else {
          console.error('[sendPushToUser] failed for endpoint', sub.endpoint, err)
        }
      }
    })
  )
}

export async function sendNotificationToUser(
  userId: string,
  opts: {
    email?: { to: string; subject: string; html: string }
    push: { title: string; body: string; url?: string }
  }
): Promise<void> {
  const tasks: Promise<void>[] = [sendPushToUser(userId, opts.push)]

  if (opts.email) {
    tasks.push(sendEmail(opts.email.to, opts.email.subject, opts.email.html))
  }

  await Promise.all(tasks)
}
