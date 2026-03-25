'use server'

import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

interface RegisterData {
  token: string
  name: string
  password: string
}

export async function registerUser(data: RegisterData): Promise<{ success: true } | { error: string }> {
  const { token, name, password } = data

  // 1. Find invite by token
  const invite = await prisma.invite.findUnique({
    where: { token },
  })

  if (!invite) {
    return { error: 'This invite link is invalid or has expired.' }
  }

  if (invite.usedAt) {
    return { error: 'This invite link has already been used.' }
  }

  if (invite.expiresAt < new Date()) {
    return { error: 'This invite link has expired.' }
  }

  // 2. Hash password
  const hashedPassword = await bcrypt.hash(password, 12)

  try {
    // 3. Create user
    const user = await prisma.user.create({
      data: {
        name,
        email: invite.email,
        password: hashedPassword,
        role: invite.role,
      },
    })

    // 4. If TEACHER and roomId → create RoomTeacher
    if (invite.role === 'TEACHER' && invite.roomId) {
      await prisma.roomTeacher.create({
        data: {
          roomId: invite.roomId,
          userId: user.id,
        },
      })
    }

    // 5. If PARENT and childId → create Guardianship
    if (invite.role === 'PARENT' && invite.childId) {
      await prisma.guardianship.create({
        data: {
          userId: user.id,
          childId: invite.childId,
          relationship: 'Parent',
          isAuthorizedPickup: true,
        },
      })
    }

    // 6. Mark invite as used
    await prisma.invite.update({
      where: { id: invite.id },
      data: { usedAt: new Date() },
    })

    return { success: true }
  } catch (err) {
    console.error('Registration error:', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    if (message.includes('Unique constraint')) {
      return { error: 'An account with this email already exists.' }
    }
    return { error: 'Failed to create account. Please try again.' }
  }
}
