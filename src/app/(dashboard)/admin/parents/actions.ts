'use server'

import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

type ActionResult = { error: string; success?: never } | { success: true; error?: never }

async function requireAdmin(): Promise<{ error: string } | null> {
  const session = await auth()
  if (!session || session.user.role !== 'ADMIN') {
    return { error: 'Unauthorized' }
  }
  return null
}

export async function linkParentToChild(
  parentId: string,
  childId: string,
  relationship: string
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  if (!parentId || !childId || !relationship) {
    return { error: 'All fields are required' }
  }

  try {
    await prisma.guardianship.create({
      data: {
        userId: parentId,
        childId,
        relationship,
      },
    })
  } catch {
    return { error: 'This parent may already be linked to this child' }
  }

  revalidatePath('/admin/parents')
  revalidatePath(`/admin/children/${childId}`)
  return { success: true }
}

export async function unlinkParentFromChild(
  parentId: string,
  childId: string
): Promise<ActionResult> {
  const authError = await requireAdmin()
  if (authError) return authError

  await prisma.guardianship.deleteMany({
    where: { userId: parentId, childId },
  })

  revalidatePath('/admin/parents')
  revalidatePath(`/admin/children/${childId}`)
  return { success: true }
}
