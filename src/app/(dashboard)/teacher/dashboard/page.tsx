import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TeacherCheckinButton } from './teacher-checkin-button'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { FileText, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

export default async function TeacherDashboardPage() {
  const session = await auth()
  if (!session || (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN')) {
    redirect('/dashboard')
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  const roomTeachers = await prisma.roomTeacher.findMany({
    where: { userId: session.user.id },
    include: {
      room: {
        include: {
          children: {
            where: { isActive: true },
            include: {
              attendanceRecords: {
                where: { date: today },
                take: 1,
              },
            },
            orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
          },
        },
      },
    },
  })

  const rooms = roomTeachers.map((rt) => rt.room)

  if (rooms.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Dashboard</h1>
        </div>
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground">
              You have not been assigned to any rooms yet. Contact your administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  function formatTime(date: Date | null | undefined) {
    if (!date) return '—'
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  function getStatus(record: { checkInTime: Date | null; checkOutTime: Date | null } | undefined) {
    if (!record || !record.checkInTime) return 'none' as const
    if (record.checkOutTime) return 'out' as const
    return 'in' as const
  }

  function StatusBadge({ status }: { status: 'none' | 'in' | 'out' }) {
    if (status === 'none') {
      return <Badge variant="secondary">Not In</Badge>
    }
    if (status === 'in') {
      return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Checked In</Badge>
    }
    return <Badge variant="outline" className="text-muted-foreground">Checked Out</Badge>
  }

  function RoomTable({ room }: { room: (typeof rooms)[number] }) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Child</TableHead>
              <TableHead>DOB</TableHead>
              <TableHead>Allergies</TableHead>
              <TableHead>Check-In</TableHead>
              <TableHead>Check-Out</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {room.children.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No children in this room
                </TableCell>
              </TableRow>
            ) : (
              room.children.map((child) => {
                const record = child.attendanceRecords[0]
                const status = getStatus(record)
                return (
                  <TableRow key={child.id}>
                    <TableCell className="font-medium">
                      {child.firstName} {child.lastName}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(child.dateOfBirth).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {child.allergies ? (
                        <Badge variant="destructive" className="text-xs">
                          {child.allergies}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">None</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {record ? formatTime(record.checkInTime) : '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {record ? formatTime(record.checkOutTime) : '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 flex-wrap">
                        <TeacherCheckinButton
                          childId={child.id}
                          childName={child.firstName}
                          currentStatus={status}
                        />
                        <Link
                          href={`/teacher/children/${child.id}/report`}
                          className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }))}
                        >
                          <FileText className="mr-1 size-3" />
                          Log Report
                        </Link>
                        <Link
                          href={`/teacher/children/${child.id}/incident`}
                          className={cn(buttonVariants({ size: 'sm', variant: 'ghost' }))}
                        >
                          <AlertTriangle className="mr-1 size-3" />
                          Log Incident
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Dashboard</h1>
        <p className="text-muted-foreground">Today&apos;s attendance for your room(s)</p>
      </div>

      {rooms.length === 1 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">{rooms[0].name}</h2>
          <RoomTable room={rooms[0]} />
        </div>
      ) : (
        <Tabs defaultValue={rooms[0].id}>
          <TabsList>
            {rooms.map((room) => (
              <TabsTrigger key={room.id} value={room.id}>
                {room.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {rooms.map((room) => (
            <TabsContent key={room.id} value={room.id} className="mt-4">
              <RoomTable room={room} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
