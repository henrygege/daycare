import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { NewThreadDialog } from './new-thread-dialog'

export default async function ParentMessagesPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  const threads = await prisma.messageThread.findMany({
    where: { parentId: session.user.id },
    include: {
      child: { select: { firstName: true, lastName: true } },
      teacher: { select: { name: true } },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      _count: {
        select: {
          messages: {
            where: {
              readAt: null,
              senderId: { not: session.user.id },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  // Get children for new thread dialog
  const guardianships = await prisma.guardianship.findMany({
    where: { userId: session.user.id },
    include: {
      child: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          roomId: true,
          room: {
            include: {
              roomTeachers: {
                include: {
                  user: { select: { id: true, name: true } },
                },
              },
            },
          },
        },
      },
    },
  })

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Messages</h1>
        <NewThreadDialog guardianships={guardianships} />
      </div>

      {threads.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No conversations yet. Start one by clicking &ldquo;New Conversation&rdquo;.
        </div>
      ) : (
        <div className="space-y-2">
          {threads.map((thread) => {
            const lastMessage = thread.messages[0]
            const unreadCount = thread._count.messages

            return (
              <Link key={thread.id} href={`/parent/messages/${thread.id}`}>
                <Card className="hover:bg-accent transition-colors cursor-pointer">
                  <CardContent className="py-4 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">
                          {thread.child.firstName} {thread.child.lastName}
                        </p>
                        <span className="text-muted-foreground text-sm">·</span>
                        <p className="text-sm text-muted-foreground truncate">
                          {thread.teacher.name ?? 'Teacher'}
                        </p>
                      </div>
                      {lastMessage && (
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {lastMessage.content}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {lastMessage && (
                        <p className="text-xs text-muted-foreground">
                          {new Date(lastMessage.createdAt).toLocaleDateString()}
                        </p>
                      )}
                      {unreadCount > 0 && (
                        <Badge variant="default">{unreadCount}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
