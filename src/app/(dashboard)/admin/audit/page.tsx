import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props {
  searchParams: Promise<{ from?: string; to?: string }>
}

export default async function AdminAuditPage({ searchParams }: Props) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const { from, to } = await searchParams

  const dateFilter: { gte?: Date; lte?: Date } = {}
  if (from) {
    dateFilter.gte = new Date(from)
  }
  if (to) {
    const toDate = new Date(to)
    toDate.setHours(23, 59, 59, 999)
    dateFilter.lte = toDate
  }

  const records = await prisma.attendanceRecord.findMany({
    where:
      Object.keys(dateFilter).length > 0
        ? { checkInTime: dateFilter }
        : undefined,
    orderBy: { checkInTime: 'desc' },
    take: 100,
    include: {
      child: {
        select: {
          firstName: true,
          lastName: true,
          room: { select: { name: true } },
        },
      },
      checkInBy: { select: { name: true } },
      checkOutBy: { select: { name: true } },
    },
  })

  function formatTime(date: Date | null) {
    if (!date) return '—'
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">Attendance Audit Log</h1>

      <form className="flex flex-wrap gap-4 items-end">
        <div className="space-y-1">
          <Label htmlFor="from">From</Label>
          <Input
            id="from"
            name="from"
            type="date"
            defaultValue={from ?? ''}
            className="w-40"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">To</Label>
          <Input
            id="to"
            name="to"
            type="date"
            defaultValue={to ?? ''}
            className="w-40"
          />
        </div>
        <button
          type="submit"
          className="h-8 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Filter
        </button>
      </form>

      <div className="text-sm text-muted-foreground">
        Showing {records.length} record{records.length !== 1 ? 's' : ''} (max 100)
      </div>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Child</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Check-in Time</TableHead>
              <TableHead>Checked in By</TableHead>
              <TableHead>Check-out Time</TableHead>
              <TableHead>Checked out By</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No records found.
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="whitespace-nowrap">
                    {new Date(record.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {record.child.firstName} {record.child.lastName}
                  </TableCell>
                  <TableCell>{record.child.room?.name ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatTime(record.checkInTime)}
                  </TableCell>
                  <TableCell>{record.checkInBy?.name ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatTime(record.checkOutTime)}
                  </TableCell>
                  <TableCell>{record.checkOutBy?.name ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
