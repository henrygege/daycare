import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { buttonVariants } from '@/components/ui/button'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export default async function ParentChildrenPage() {
  const session = await auth()
  if (!session || session.user.role !== 'PARENT') {
    redirect('/dashboard')
  }

  const today = new Date(new Date().toISOString().split('T')[0])

  const guardianships = await prisma.guardianship.findMany({
    where: { userId: session.user.id },
    include: {
      child: {
        include: {
          room: true,
          attendanceRecords: {
            where: { date: today },
            take: 1,
          },
        },
      },
    },
  })

  const children = guardianships.map((g) => g.child)

  function getStatusBadge(child: (typeof children)[number]) {
    const record = child.attendanceRecords[0]
    if (!record || !record.checkInTime) {
      return <Badge variant="secondary">Not checked in</Badge>
    }
    if (record.checkOutTime) {
      return <Badge variant="outline" className="text-muted-foreground">Checked out</Badge>
    }
    return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Checked in</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Children</h1>
        <p className="text-muted-foreground">View daily reports and activity for each child</p>
      </div>

      {children.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No children linked to your account. Contact your administrator.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {children.map((child) => {
            const initials = `${child.firstName[0]}${child.lastName[0]}`
            return (
              <Card key={child.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-center gap-4 pb-2">
                  <Avatar className="size-12">
                    {child.photoUrl && (
                      <AvatarImage src={child.photoUrl} alt={`${child.firstName} ${child.lastName}`} />
                    )}
                    <AvatarFallback className="font-semibold">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base">
                      {child.firstName} {child.lastName}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground truncate">
                      {child.room?.name ?? 'No room assigned'}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 flex-1">
                  <div>{getStatusBadge(child)}</div>
                  <Link
                    href={`/parent/children/${child.id}`}
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'w-full')}
                  >
                    View Details
                    <ChevronRight className="ml-1 size-4" />
                  </Link>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
