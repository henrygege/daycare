import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CheckinButton } from './checkin-button'
import Image from 'next/image'

export default async function ParentDashboardPage() {
  const session = await auth()
  if (!session || session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  const guardianships = await prisma.guardianship.findMany({
    where: { userId: session.user.id },
    include: {
      child: {
        include: {
          room: true,
          attendanceRecords: {
            where: { date: today },
            take: 1,
          },
        },
      },
    },
  })

  const children = guardianships.map((g) => g.child)

  function getAttendanceStatus(child: (typeof children)[number]) {
    const record = child.attendanceRecords[0]
    if (!record || !record.checkInTime) return 'none' as const
    if (record.checkOutTime) return 'out' as const
    return 'in' as const
  }

  function formatTime(date: Date | null) {
    if (!date) return null
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  function getStatusLabel(child: (typeof children)[number]) {
    const record = child.attendanceRecords[0]
    if (!record || !record.checkInTime) {
      return <Badge variant="secondary">Not checked in</Badge>
    }
    if (record.checkOutTime) {
      return (
        <Badge variant="outline" className="text-muted-foreground">
          Checked out at {formatTime(record.checkOutTime)}
        </Badge>
      )
    }
    return (
      <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
        Checked in at {formatTime(record.checkInTime)}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Dashboard</h1>
        <p className="text-muted-foreground">Today&apos;s check-in status for your children</p>
      </div>

      {children.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No children linked to your account. Contact your administrator.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {children.map((child) => {
            const status = getAttendanceStatus(child)
            const initials = `${child.firstName[0]}${child.lastName[0]}`
            return (
              <Card key={child.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                  <Avatar className="size-14">
                    {child.photoUrl && (
                      <AvatarImage src={child.photoUrl} alt={`${child.firstName} ${child.lastName}`} />
                    )}
                    <AvatarFallback className="text-lg font-semibold">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg">
                      {child.firstName} {child.lastName}
                    </CardTitle>
                    {child.room ? (
                      <p className="text-sm text-muted-foreground truncate">{child.room.name}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">No room assigned</p>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 flex-1">
                  <div>{getStatusLabel(child)}</div>
                  <CheckinButton
                    childId={child.id}
                    childName={child.firstName}
                    currentStatus={status}
                  />
                  {status === 'out' && (
                    <p className="text-sm text-center text-muted-foreground">
                      Checked out for today
                    </p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
