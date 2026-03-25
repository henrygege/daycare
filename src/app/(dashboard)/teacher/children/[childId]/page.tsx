import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import Link from 'next/link'
import { FileText, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PageProps {
  params: Promise<{ childId: string }>
}

const moodEmoji: Record<string, string> = {
  HAPPY: '😊',
  NEUTRAL: '😐',
  SAD: '😢',
  FUSSY: '😠',
}

export default async function TeacherChildDetailPage({ params }: PageProps) {
  const { childId } = await params
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    redirect('/dashboard')
  }

  const child = await prisma.child.findUnique({
    where: { id: childId },
    include: { room: true },
  })

  if (!child) notFound()

  const today = new Date(new Date().toISOString().split('T')[0])

  // Last 7 days
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

  const [todayReport, recentAttendance] = await Promise.all([
    prisma.dailyReport.findUnique({
      where: { childId_date: { childId, date: today } },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        childId,
        date: { gte: sevenDaysAgo },
      },
      orderBy: { date: 'desc' },
    }),
  ])

  function formatTime(date: Date | null | undefined) {
    if (!date) return '—'
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {child.firstName} {child.lastName}
          </h1>
          {child.room && (
            <p className="text-muted-foreground">{child.room.name}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link
            href={`/teacher/children/${childId}/report`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            <FileText className="mr-1 size-4" />
            Log Report
          </Link>
          <Link
            href={`/teacher/children/${childId}/incident`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            <AlertTriangle className="mr-1 size-4" />
            Log Incident
          </Link>
        </div>
      </div>

      {/* Child Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Child Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-muted-foreground">Date of Birth</p>
            <p className="font-medium">{new Date(child.dateOfBirth).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Room</p>
            <p className="font-medium">{child.room?.name ?? 'No room assigned'}</p>
          </div>
          {child.allergies && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground">Allergies</p>
              <Badge variant="destructive" className="mt-1">{child.allergies}</Badge>
            </div>
          )}
          {child.medicalNotes && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground">Medical Notes</p>
              <p className="font-medium">{child.medicalNotes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Today's Report Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today&apos;s Daily Report</CardTitle>
        </CardHeader>
        <CardContent>
          {!todayReport ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">No report submitted yet for today.</p>
              <Link
                href={`/teacher/children/${childId}/report`}
                className={cn(buttonVariants({ size: 'sm' }))}
              >
                Log Report
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-muted-foreground">Mood</p>
                <p className="font-medium">
                  {moodEmoji[todayReport.mood]} {todayReport.mood.charAt(0) + todayReport.mood.slice(1).toLowerCase()}
                </p>
              </div>
              {todayReport.napDuration != null && (
                <div>
                  <p className="text-muted-foreground">Nap Duration</p>
                  <p className="font-medium">{todayReport.napDuration} min</p>
                </div>
              )}
              {todayReport.diaperChanges != null && (
                <div>
                  <p className="text-muted-foreground">Diaper Changes</p>
                  <p className="font-medium">{todayReport.diaperChanges}</p>
                </div>
              )}
              {todayReport.mealsEaten && (
                <div className="sm:col-span-2">
                  <p className="text-muted-foreground">Meals</p>
                  <p className="font-medium">{todayReport.mealsEaten}</p>
                </div>
              )}
              {todayReport.activities && (
                <div className="sm:col-span-2">
                  <p className="text-muted-foreground">Activities</p>
                  <p className="font-medium">{todayReport.activities}</p>
                </div>
              )}
              {todayReport.notes && (
                <div className="sm:col-span-2">
                  <p className="text-muted-foreground">Notes</p>
                  <p className="font-medium">{todayReport.notes}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Attendance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Attendance (Last 7 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          {recentAttendance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No attendance records found.</p>
          ) : (
            <div className="space-y-2">
              {recentAttendance.map((record) => (
                <div key={record.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {new Date(record.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  <div className="flex gap-3">
                    <span>In: {formatTime(record.checkInTime)}</span>
                    <span>Out: {formatTime(record.checkOutTime)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
