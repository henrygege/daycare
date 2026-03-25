'use client'

import { signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PushSubscribe } from '@/components/push-subscribe'
import type { Role } from '@prisma/client'

interface TopbarProps {
  name: string | null | undefined
  role: Role
}

const roleLabels: Record<Role, string> = {
  ADMIN: 'Admin',
  TEACHER: 'Teacher',
  PARENT: 'Parent',
}

const roleVariants: Record<Role, 'default' | 'secondary' | 'outline'> = {
  ADMIN: 'default',
  TEACHER: 'secondary',
  PARENT: 'outline',
}

export function Topbar({ name, role }: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-card px-4">
      <div />
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">{name ?? 'Unknown'}</span>
        <Badge variant={roleVariants[role]}>{roleLabels[role]}</Badge>
        <PushSubscribe />
        <Button
          variant="outline"
          size="sm"
          onClick={() => signOut({ callbackUrl: '/login' })}
        >
          Sign Out
        </Button>
      </div>
    </header>
  )
}
