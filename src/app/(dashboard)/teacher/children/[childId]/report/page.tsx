import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ReportForm } from './report-form'

interface PageProps {
  params: Promise<{ childId: string }>
}

export default async function TeacherReportPage({ params }: PageProps) {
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

  const today = new Date(new Date().toISOString().split('T')[0])

  const existingReport = await prisma.dailyReport.findUnique({
    where: { childId_date: { childId, date: today } },
  })

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Report</h1>
        <p className="text-muted-foreground">
          {child.firstName} {child.lastName} — {new Date().toLocaleDateString()}
        </p>
      </div>

      {existingReport && (
        <Card className="border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-800 dark:text-green-200">
              Report already submitted today — you can update it below
            </CardTitle>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{existingReport ? 'Update Report' : 'New Daily Report'}</CardTitle>
        </CardHeader>
        <CardContent>
          <ReportForm childId={childId} existing={existingReport} />
        </CardContent>
      </Card>
    </div>
  )
}
