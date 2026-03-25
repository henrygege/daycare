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
import { InviteParentDialog } from './invite-parent-dialog'

export default async function ParentsPage() {
  const session = await auth()

  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const [parents, activeChildren] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'PARENT' },
      include: {
        guardianships: {
          include: { child: true },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.child.findMany({
      where: { isActive: true },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    }),
  ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Parents</h1>
          <p className="text-sm text-muted-foreground">Manage parent accounts</p>
        </div>
        <InviteParentDialog children={activeChildren} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Children</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {parents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No parents yet. Invite one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                parents.map((parent) => (
                  <TableRow key={parent.id}>
                    <TableCell className="font-medium">
                      {parent.name ?? <span className="italic text-muted-foreground">No name</span>}
                    </TableCell>
                    <TableCell>{parent.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {parent.guardianships.length === 0 ? (
                          <span className="text-sm text-muted-foreground">None linked</span>
                        ) : (
                          parent.guardianships.map((g) => (
                            <Badge key={g.id} variant="secondary">
                              {g.child.firstName} {g.child.lastName}
                            </Badge>
                          ))
                        )}
                      </div>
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
