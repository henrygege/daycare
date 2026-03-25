import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { EventDialog } from './event-dialog'
import { deleteEvent } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export default async function AdminEventsPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [events, rooms] = await Promise.all([
    prisma.event.findMany({
      where: { date: { gte: today } },
      orderBy: { date: 'asc' },
      include: {
        room: { select: { name: true } },
        postedBy: { select: { name: true } },
      },
    }),
    prisma.room.findMany({ orderBy: { name: 'asc' } }),
  ])

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Upcoming Events</h1>
        <EventDialog rooms={rooms} />
      </div>

      {events.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No upcoming events.
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((event) => (
            <Card key={event.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base">{event.title}</CardTitle>
                    {event.room ? (
                      <Badge variant="secondary">{event.room.name}</Badge>
                    ) : (
                      <Badge variant="outline">All Rooms</Badge>
                    )}
                  </div>
                  <form
                    action={async () => {
                      'use server'
                      await deleteEvent(event.id)
                    }}
                  >
                    <Button type="submit" variant="destructive" size="sm">
                      Delete
                    </Button>
                  </form>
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
