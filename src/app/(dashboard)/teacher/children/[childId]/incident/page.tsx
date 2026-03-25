import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IncidentForm } from './incident-form'

interface PageProps {
  params: Promise<{ childId: string }>
}

const severityColors = {
  LOW: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  HIGH: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export default async function TeacherIncidentPage({ params }: PageProps) {
  const { childId } = await params
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    redirect('/dashboard')
  }

  const child = await prisma.child.findUnique({
    where: { id: childId },
    select: { id: true, firstName: true, lastName: true },
  })

  if (!child) notFound()

  const incidents = await prisma.incidentReport.findMany({
    where: { childId },
    include: { reportedBy: { select: { name: true } } },
    orderBy: { date: 'desc' },
  })

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Incident Reports</h1>
        <p className="text-muted-foreground">
          {child.firstName} {child.lastName}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New Incident Report</CardTitle>
        </CardHeader>
        <CardContent>
          <IncidentForm childId={childId} />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Past Incidents</h2>
        {incidents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No incidents recorded.</p>
        ) : (
          <div className="space-y-3">
            {incidents.map((incident) => (
              <Card key={incident.id}>
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm flex-1">{incident.description}</p>
                    <Badge className={severityColors[incident.severity]}>
                      {incident.severity}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{new Date(incident.date).toLocaleDateString()}</span>
                    {incident.reportedBy.name && (
                      <span>Reported by {incident.reportedBy.name}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
