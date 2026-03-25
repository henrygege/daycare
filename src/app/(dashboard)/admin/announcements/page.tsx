import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { AnnouncementDialog } from './announcement-dialog'
import { deleteAnnouncement } from './actions'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export default async function AdminAnnouncementsPage() {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [announcements, rooms] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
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
        <h1 className="text-2xl font-bold">Announcements</h1>
        <AnnouncementDialog rooms={rooms} />
      </div>

      {announcements.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No announcements yet.
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Card key={announcement.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base">{announcement.title}</CardTitle>
                    {announcement.room ? (
                      <Badge variant="secondary">{announcement.room.name}</Badge>
                    ) : (
                      <Badge variant="outline">All Rooms</Badge>
                    )}
                  </div>
                  <form
                    action={async () => {
                      'use server'
                      await deleteAnnouncement(announcement.id)
                    }}
                  >
                    <Button type="submit" variant="destructive" size="sm">
                      Delete
                    </Button>
                  </form>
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
