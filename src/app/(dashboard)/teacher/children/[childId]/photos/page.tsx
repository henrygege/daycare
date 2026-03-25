import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import { UploadPhotoDialog } from './upload-photo-dialog'
import { Card, CardContent } from '@/components/ui/card'

interface Props {
  params: Promise<{ childId: string }>
}

export default async function TeacherChildPhotosPage({ params }: Props) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'TEACHER' && session.user.role !== 'ADMIN') {
    redirect('/dashboard')
  }

  const { childId } = await params

  const child = await prisma.child.findUnique({
    where: { id: childId },
    select: { id: true, firstName: true, lastName: true },
  })

  if (!child) {
    redirect('/teacher/dashboard')
  }

  const photos = await prisma.photo.findMany({
    where: { childId },
    orderBy: { createdAt: 'desc' },
    include: {
      uploadedBy: { select: { name: true } },
    },
  })

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Photos — {child.firstName} {child.lastName}
          </h1>
          <p className="text-muted-foreground">{photos.length} photo{photos.length !== 1 ? 's' : ''}</p>
        </div>
        <UploadPhotoDialog childId={childId} />
      </div>

      {photos.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No photos yet. Upload the first one!
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {photos.map((photo) => (
            <Card key={photo.id} className="overflow-hidden">
              <div className="relative aspect-square">
                <Image
                  src={photo.url}
                  alt={photo.caption ?? `Photo of ${child.firstName}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                />
              </div>
              {(photo.caption || photo.uploadedBy?.name) && (
                <CardContent className="p-2 space-y-1">
                  {photo.caption && (
                    <p className="text-sm font-medium line-clamp-2">{photo.caption}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {new Date(photo.createdAt).toLocaleDateString()}
                    {photo.uploadedBy?.name ? ` · ${photo.uploadedBy.name}` : ''}
                  </p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
