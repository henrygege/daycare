import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { InviteTeacherDialog } from './invite-teacher-dialog'
import { AssignRoomDialog } from './assign-room-dialog'

export default async function StaffPage() {
  const session = await auth()

  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [teachers, rooms] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'TEACHER' },
      include: {
        roomTeachers: {
          include: { room: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.room.findMany({ orderBy: { name: 'asc' } }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Staff</h1>
          <p className="text-sm text-muted-foreground">Manage teachers and room assignments</p>
        </div>
        <InviteTeacherDialog rooms={rooms} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Assigned Rooms</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No teachers yet. Invite one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                teachers.map((teacher) => (
                  <TableRow key={teacher.id}>
                    <TableCell className="font-medium">
                      {teacher.name ?? <span className="text-muted-foreground italic">No name</span>}
                    </TableCell>
                    <TableCell>{teacher.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {teacher.roomTeachers.length === 0 ? (
                          <span className="text-sm text-muted-foreground">None</span>
                        ) : (
                          teacher.roomTeachers.map((rt) => (
                            <Badge key={rt.roomId} variant="secondary">
                              {rt.room.name}
                            </Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <AssignRoomDialog
                        userId={teacher.id}
                        userName={teacher.name ?? teacher.email}
                        assignedRooms={teacher.roomTeachers.map((rt) => rt.room)}
                        allRooms={rooms}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
