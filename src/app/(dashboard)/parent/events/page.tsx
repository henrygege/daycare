import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function ParentEventsPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  const guardianships = await prisma.guardianship.findMany({
    where: { userId: session.user.id },
    include: { child: { select: { roomId: true } } },
  })

  const roomIds = guardianships
    .map((g) => g.child.roomId)
    .filter((id): id is string => id !== null)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const events = await prisma.event.findMany({
    where: {
      date: { gte: today },
      OR: [
        { roomId: null },
        { roomId: { in: roomIds } },
      ],
    },
    orderBy: { date: 'asc' },
    include: {
      room: { select: { name: true } },
    },
  })

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">Upcoming Events</h1>

      {events.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No upcoming events.
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <Card key={event.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">{event.title}</CardTitle>
                  {event.room ? (
                    <Badge variant="secondary">{event.room.name}</Badge>
                  ) : (
                    <Badge variant="outline">All Rooms</Badge>
                  )}
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  {new Date(event.date).toLocaleDateString(undefined, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </CardHeader>
              {event.description && (
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap">{event.description}</p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
