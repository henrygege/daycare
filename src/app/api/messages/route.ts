import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'
import { sendPushToUser } from '@/lib/notifications'

export async function POST(request: NextRequest) {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { threadId, content } = body

  if (!threadId || !content?.trim()) {
    return NextResponse.json({ error: 'threadId and content are required' }, { status: 400 })
  }

  const thread = await prisma.messageThread.findUnique({
    where: { id: threadId },
  })

  if (!thread) {
    return NextResponse.json({ error: 'Thread not found' }, { status: 404 })
  }

  const userId = session.user.id
  if (thread.parentId !== userId && thread.teacherId !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const message = await prisma.message.create({
    data: {
      threadId,
      senderId: userId,
      content: content.trim(),
    },
    include: {
      sender: {
        select: { id: true, name: true },
      },
    },
  })

  // Send push notification to the recipient — best-effort
  try {
    const fullThread = await prisma.messageThread.findUnique({
      where: { id: threadId },
      select: { parentId: true, teacherId: true },
    })
    if (fullThread) {
      const recipientId =
        userId === fullThread.parentId ? fullThread.teacherId : fullThread.parentId
      await sendPushToUser(recipientId, {
        title: 'New Message',
        body: 'You have a new message',
        url: `/messages/${threadId}`,
      })
    }
  } catch (err) {
    console.error('[POST /api/messages] notification error', err)
  }

  return NextResponse.json({ success: true, message })
}
