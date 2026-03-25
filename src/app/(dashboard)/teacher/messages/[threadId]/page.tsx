import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { MessageView } from './message-view'

interface Props {
  params: Promise<{ threadId: string }>
}

export default async function TeacherMessageThreadPage({ params }: Props) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const { threadId } = await params

  const thread = await prisma.messageThread.findUnique({
    where: { id: threadId },
    include: {
      child: { select: { firstName: true, lastName: true } },
      parent: { select: { id: true, name: true } },
      messages: {
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, name: true } },
        },
      },
    },
  })

  if (!thread || thread.teacherId !== session.user.id) {
    redirect('/teacher/messages')
  }

  // Mark unread messages as read
  await prisma.message.updateMany({
    where: {
      threadId,
      readAt: null,
      senderId: { not: session.user.id },
    },
    data: { readAt: new Date() },
  })

  return (
    <div className="container mx-auto py-6 max-w-3xl">
      <div className="mb-4">
        <h1 className="text-2xl font-bold">
          {thread.child.firstName} {thread.child.lastName}
        </h1>
        <p className="text-muted-foreground">
          Conversation with {thread.parent.name ?? 'Parent'}
        </p>
      </div>
      <MessageView
        threadId={threadId}
        currentUserId={session.user.id}
        initialMessages={thread.messages.map((m) => ({
          id: m.id,
          content: m.content,
          senderId: m.senderId,
          senderName: m.sender.name ?? 'Unknown',
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  )
}
