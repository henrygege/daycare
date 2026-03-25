import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { resend } from '@/lib/mail'
import type { Role } from '@prisma/client'
import { inviteEmailHtml } from '@/lib/email-templates'

export async function POST(req: NextRequest) {
  const session = await auth()

  if (!session || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { email?: string; role?: Role; roomId?: string; childId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { email, role, roomId, childId } = body

  if (!email || !role) {
    return NextResponse.json({ error: 'email and role are required' }, { status: 400 })
  }

  const validRoles: Role[] = ['ADMIN', 'TEACHER', 'PARENT']
  if (!validRoles.includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }

  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours

  const invite = await prisma.invite.create({
    data: {
      email,
      role,
      roomId: roomId ?? null,
      childId: childId ?? null,
      expiresAt,
      invitedByUserId: session.user.id,
    },
  })

  const inviteUrl = `${process.env.AUTH_URL}/register?token=${invite.token}`

  await resend.emails.send({
    from: 'Little Stars Daycare <noreply@littlestarsdaycare.com>',
    to: email,
    subject: "You've been invited to Little Stars Daycare",
    html: inviteEmailHtml(role, inviteUrl),
  })

  return NextResponse.json({ success: true, inviteId: invite.id }, { status: 201 })
}
