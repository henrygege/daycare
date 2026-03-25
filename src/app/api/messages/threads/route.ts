import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (session.user.role !== 'PARENT') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { childId, teacherId } = body

  if (!childId || !teacherId) {
    return NextResponse.json({ error: 'childId and teacherId are required' }, { status: 400 })
  }

  const guardianship = await prisma.guardianship.findUnique({
    where: {
      userId_childId: {
        userId: session.user.id,
        childId,
      },
    },
  })

  if (!guardianship) {
    return NextResponse.json({ error: 'Forbidden: not a guardian of this child' }, { status: 403 })
  }

  const existingThread = await prisma.messageThread.findUnique({
    where: {
      childId_parentId_teacherId: {
        childId,
        parentId: session.user.id,
        teacherId,
      },
    },
  })

  if (existingThread) {
    return NextResponse.json({ success: true, threadId: existingThread.id })
  }

  const thread = await prisma.messageThread.create({
    data: {
      childId,
      parentId: session.user.id,
      teacherId,
    },
  })

  return NextResponse.json({ success: true, threadId: thread.id })
}
