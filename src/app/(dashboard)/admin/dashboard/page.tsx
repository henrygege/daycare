import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export default async function AdminDashboardPage() {
  const session = await auth()

  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let totalChildren = 0, totalStaff = 0, totalRooms = 0, todayAttendance = 0
  let rooms: { id: string; name: string; ageRange: string; capacity: number; roomTeachers: unknown[] }[] = []
  const roomCheckedInCount: Record<string, number> = {}

  try {
    const [c, s, r, a, roomList, attendanceByRoom] = await Promise.all([
      prisma.child.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: 'TEACHER' } }),
      prisma.room.count(),
      prisma.attendanceRecord.count({
        where: { date: today, checkInTime: { not: null }, checkOutTime: null },
      }),
      prisma.room.findMany({ include: { roomTeachers: true }, orderBy: { name: 'asc' } }),
      prisma.attendanceRecord.groupBy({
        by: ['childId'],
        where: { date: today, checkInTime: { not: null }, checkOutTime: null },
      }),
    ])
    totalChildren = c; totalStaff = s; totalRooms = r; todayAttendance = a; rooms = roomList

    const checkedInChildIds = new Set(attendanceByRoom.map((r) => r.childId))
    const checkedInChildren = checkedInChildIds.size > 0
      ? await prisma.child.findMany({
          where: { id: { in: Array.from(checkedInChildIds) }, roomId: { not: null } },
          select: { roomId: true },
        })
      : []
    for (const child of checkedInChildren) {
      if (child.roomId) roomCheckedInCount[child.roomId] = (roomCheckedInCount[child.roomId] ?? 0) + 1
    }
  } catch {
    // Database not connected — show zeros
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of Little Stars Daycare</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Enrolled Children</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalChildren}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Total Staff</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalStaff}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Total Rooms</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalRooms}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Checked In Today</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{todayAttendance}</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-medium">Rooms Overview</h2>
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Room Name</TableHead>
                  <TableHead>Age Range</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Teachers</TableHead>
                  <TableHead>Checked In Today</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No rooms found.
                    </TableCell>
                  </TableRow>
                ) : (
                  rooms.map((room) => (
                    <TableRow key={room.id}>
                      <TableCell className="font-medium">{room.name}</TableCell>
                      <TableCell>{room.ageRange}</TableCell>
                      <TableCell>{room.capacity}</TableCell>
                      <TableCell>{room.roomTeachers.length}</TableCell>
                      <TableCell>{roomCheckedInCount[room.id] ?? 0}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
