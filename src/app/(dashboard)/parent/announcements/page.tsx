import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function ParentAnnouncementsPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  // Get parent's children's room IDs
  const guardianships = await prisma.guardianship.findMany({
    where: { userId: session.user.id },
    include: { child: { select: { roomId: true } } },
  })

  const roomIds = guardianships
    .map((g) => g.child.roomId)
    .filter((id): id is string => id !== null)

  const announcements = await prisma.announcement.findMany({
    where: {
      OR: [
        { roomId: null }, // global
        { roomId: { in: roomIds } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      room: { select: { name: true } },
      postedBy: { select: { name: true } },
    },
  })

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">Announcements</h1>

      {announcements.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No announcements yet.
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Card key={announcement.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">{announcement.title}</CardTitle>
                  {announcement.room ? (
                    <Badge variant="secondary">{announcement.room.name}</Badge>
                  ) : (
                    <Badge variant="outline">All Rooms</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(announcement.createdAt).toLocaleDateString()} ·{' '}
                  {announcement.postedBy.name ?? 'Admin'}
                </p>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{announcement.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
