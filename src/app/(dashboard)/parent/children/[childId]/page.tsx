import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface PageProps {
  params: Promise<{ childId: string }>
}

const moodEmoji: Record<string, string> = {
  HAPPY: '😊',
  NEUTRAL: '😐',
  SAD: '😢',
  FUSSY: '😠',
}

const severityColors: Record<string, string> = {
  LOW: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  HIGH: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export default async function ParentChildDetailPage({ params }: PageProps) {
  const { childId } = await params
  const session = await auth()
  if (!session || session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  // Verify guardianship
  const guardianship = await prisma.guardianship.findUnique({
    where: { userId_childId: { userId: session.user.id, childId } },
  })
  if (!guardianship) notFound()

  const child = await prisma.child.findUnique({
    where: { id: childId },
    include: { room: true },
  })
  if (!child) notFound()

  const today = new Date(new Date().toISOString().split('T')[0])
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)

  const [todayReport, recentReports, recentPhotos, recentIncidents] = await Promise.all([
    prisma.dailyReport.findUnique({
      where: { childId_date: { childId, date: today } },
    }),
    prisma.dailyReport.findMany({
      where: { childId, date: { gte: sevenDaysAgo, lt: today } },
      orderBy: { date: 'desc' },
    }),
    prisma.photo.findMany({
      where: { childId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.incidentReport.findMany({
      where: { childId },
      orderBy: { date: 'desc' },
      take: 5,
    }),
  ])

  function ReportCard({ report, isToday = false }: { report: typeof todayReport; isToday?: boolean }) {
    if (!report) return null
    return (
      <div className={`rounded-lg border p-4 space-y-3 ${isToday ? 'border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800' : ''}`}>
        <div className="flex items-center justify-between">
          <p className="font-medium text-sm">
            {isToday ? "Today's Report" : new Date(report.date).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <span className="text-xl">{moodEmoji[report.mood]}</span>
        </div>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          {report.mealsEaten && (
            <div>
              <p className="text-muted-foreground text-xs">Meals</p>
              <p>{report.mealsEaten}</p>
            </div>
          )}
          {report.napDuration != null && (
            <div>
              <p className="text-muted-foreground text-xs">Nap</p>
              <p>{report.napDuration} min</p>
            </div>
          )}
          {report.diaperChanges != null && (
            <div>
              <p className="text-muted-foreground text-xs">Diaper Changes</p>
              <p>{report.diaperChanges}</p>
            </div>
          )}
          {report.activities && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground text-xs">Activities</p>
              <p>{report.activities}</p>
            </div>
          )}
          {report.notes && (
            <div className="sm:col-span-2">
              <p className="text-muted-foreground text-xs">Notes</p>
              <p>{report.notes}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Child Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {child.firstName} {child.lastName}
        </h1>
        {child.room && <p className="text-muted-foreground">{child.room.name}</p>}
      </div>

      {/* Child Info */}
      <Card>
        <CardContent className="pt-4 flex flex-wrap gap-3 text-sm">
          {child.allergies && (
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">Allergies:</span>
              <Badge variant="destructive">{child.allergies}</Badge>
            </div>
          )}
          {!child.allergies && (
            <span className="text-muted-foreground">No known allergies</span>
          )}
        </CardContent>
      </Card>

      {/* Today's Report */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Today&apos;s Report</h2>
        {todayReport ? (
          <ReportCard report={todayReport} isToday />
        ) : (
          <Card>
            <CardContent className="py-6 text-center text-sm text-muted-foreground">
              No daily report submitted yet for today.
            </CardContent>
          </Card>
        )}
      </div>

      {/* Last 7 Days */}
      {recentReports.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Last 7 Days</h2>
          <div className="space-y-3">
            {recentReports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        </div>
      )}

      {/* Recent Photos */}
      {recentPhotos.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Recent Photos</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {recentPhotos.map((photo) => (
              <div key={photo.id} className="aspect-square overflow-hidden rounded-lg border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.caption ?? `Photo of ${child.firstName}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Incident Reports */}
      {recentIncidents.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Recent Incidents</h2>
          <div className="space-y-3">
            {recentIncidents.map((incident) => (
              <Card key={incident.id}>
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm flex-1">{incident.description}</p>
                    <Badge className={severityColors[incident.severity]}>
                      {incident.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(incident.date).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
