import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { FilterForm } from './filter-form'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
  searchParams: Promise<{
    roomId?: string
    childId?: string
    dateFrom?: string
    dateTo?: string
  }>
}

function formatTime(date: Date | null) {
  if (!date) return '—'
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatDuration(checkIn: Date | null, checkOut: Date | null): string {
  if (!checkIn || !checkOut) return '—'
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime()
  const totalMinutes = Math.floor(diffMs / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  return `${hours}h ${minutes}m`
}

export default async function AdminReportsPage({ searchParams }: Props) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const { roomId, childId, dateFrom, dateTo } = await searchParams

  const [rooms, children] = await Promise.all([
    prisma.room.findMany({ orderBy: { name: 'asc' } }),
    prisma.child.findMany({
      where: {
        isActive: true,
        ...(roomId ? { roomId } : {}),
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: { id: true, firstName: true, lastName: true },
    }),
  ])

  const dateFilter: { gte?: Date; lte?: Date } = {}
  if (dateFrom) {
    dateFilter.gte = new Date(dateFrom)
  }
  if (dateTo) {
    const toDate = new Date(dateTo)
    toDate.setHours(23, 59, 59, 999)
    dateFilter.lte = toDate
  }

  const where: Prisma.AttendanceRecordWhereInput = {}
  if (childId) {
    where.childId = childId
  }
  if (Object.keys(dateFilter).length > 0) {
    where.date = dateFilter
  }
  if (roomId && !childId) {
    where.child = { roomId }
  }

  const records = await prisma.attendanceRecord.findMany({
    where,
    orderBy: [{ date: 'desc' }, { checkInTime: 'desc' }],
    include: {
      child: {
        select: {
          firstName: true,
          lastName: true,
          room: { select: { name: true } },
        },
      },
    },
  })

  const totalCheckIns = records.filter((r) => r.checkInTime !== null).length

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold">Attendance Reports</h1>

      <Suspense>
        <FilterForm
          rooms={rooms}
          children={children}
          currentRoomId={roomId}
          currentChildId={childId}
          currentDateFrom={dateFrom}
          currentDateTo={dateTo}
        />
      </Suspense>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">
            Total check-ins: <span className="font-semibold">{totalCheckIns}</span>
            {(dateFrom || dateTo) && (
              <span className="text-muted-foreground">
                {' '}for the selected period
              </span>
            )}
          </p>
        </CardContent>
      </Card>

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Child</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No records found.
                </TableCell>
              </TableRow>
            ) : (
              records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="whitespace-nowrap font-medium">
                    {record.child.firstName} {record.child.lastName}
                  </TableCell>
                  <TableCell>{record.child.room?.name ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {new Date(record.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatTime(record.checkInTime)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatTime(record.checkOutTime)}
                  </TableCell>
                  <TableCell>
                    {formatDuration(record.checkInTime, record.checkOutTime)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
