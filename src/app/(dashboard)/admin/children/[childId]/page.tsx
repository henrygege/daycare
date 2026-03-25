import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChildDialog } from '../child-dialog'
import { TransferRoomDialog } from './transfer-room-dialog'
import { DeactivateButton } from './deactivate-button'

interface PageProps {
  params: Promise<{ childId: string }>
}

export default async function ChildDetailPage({ params }: PageProps) {
  const session = await auth()

  if (!session || session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const { childId } = await params

  const [child, rooms] = await Promise.all([
    prisma.child.findUnique({
      where: { id: childId },
      include: {
        room: true,
        guardianships: {
          include: { user: true },
        },
        authorizedPickups: true,
      },
    }),
    prisma.room.findMany({ orderBy: { name: 'asc' } }),
  ])

  if (!child) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/children">
          <Button variant="ghost" size="sm">
            ← Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold">
            {child.firstName} {child.lastName}
          </h1>
          <p className="text-sm text-muted-foreground">Child Detail</p>
        </div>
        <div className="flex gap-2">
          <ChildDialog
            mode="edit"
            child={child}
            rooms={rooms}
            trigger={<Button variant="outline">Edit</Button>}
          />
          <TransferRoomDialog
            childId={child.id}
            currentRoomId={child.roomId}
            rooms={rooms}
          />
          <DeactivateButton
            childId={child.id}
            childName={`${child.firstName} ${child.lastName}`}
            isActive={child.isActive}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Full Name</span>
              <span className="font-medium">
                {child.firstName} {child.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date of Birth</span>
              <span>
                {child.dateOfBirth.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Room</span>
              <span>{child.room?.name ?? <span className="italic text-muted-foreground">Unassigned</span>}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={child.isActive ? 'default' : 'secondary'}>
                {child.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            {child.allergies && (
              <div>
                <p className="text-muted-foreground">Allergies</p>
                <p className="mt-1 whitespace-pre-wrap">{child.allergies}</p>
              </div>
            )}
            {child.medicalNotes && (
              <div>
                <p className="text-muted-foreground">Medical Notes</p>
                <p className="mt-1 whitespace-pre-wrap">{child.medicalNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Linked Parents / Guardians</CardTitle>
          </CardHeader>
          <CardContent>
            {child.guardianships.length === 0 ? (
              <p className="text-sm text-muted-foreground">No parents linked yet.</p>
            ) : (
              <ul className="space-y-3">
                {child.guardianships.map((g) => (
                  <li key={g.id} className="text-sm">
                    <p className="font-medium">{g.user.name ?? g.user.email}</p>
                    <p className="text-muted-foreground">
                      {g.relationship}
                      {g.isAuthorizedPickup && ' · Authorized Pickup'}
                    </p>
                    <p className="text-muted-foreground">{g.user.email}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Authorized Pickups</CardTitle>
          </CardHeader>
          <CardContent>
            {child.authorizedPickups.length === 0 ? (
              <p className="text-sm text-muted-foreground">No authorized pickups listed.</p>
            ) : (
              <ul className="space-y-3">
                {child.authorizedPickups.map((ap) => (
                  <li key={ap.id} className="text-sm">
                    <p className="font-medium">{ap.name}</p>
                    <p className="text-muted-foreground">
                      {ap.relationship} · {ap.phone}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
