'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { teacherCheckIn, teacherCheckOut } from './actions'
import { LogIn, LogOut } from 'lucide-react'

interface TeacherCheckinButtonProps {
  childId: string
  childName: string
  currentStatus: 'none' | 'in' | 'out'
}

export function TeacherCheckinButton({ childId, childName, currentStatus }: TeacherCheckinButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      if (currentStatus === 'none') {
        const result = await teacherCheckIn(childId)
        if (result.error) {
          toast.error(result.error)
        } else {
          toast.success(`${childName} checked in`)
        }
      } else if (currentStatus === 'in') {
        const result = await teacherCheckOut(childId)
        if (result.error) {
          toast.error(result.error)
        } else {
          toast.success(`${childName} checked out`)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  if (currentStatus === 'out') {
    return (
      <span className="text-xs text-muted-foreground">Done</span>
    )
  }

  const isCheckIn = currentStatus === 'none'

  return (
    <Button
      onClick={handleClick}
      disabled={loading}
      size="sm"
      variant={isCheckIn ? 'default' : 'outline'}
    >
      {isCheckIn ? (
        <LogIn className="mr-1 size-3" />
      ) : (
        <LogOut className="mr-1 size-3" />
      )}
      {loading ? '...' : isCheckIn ? 'Check In' : 'Check Out'}
    </Button>
  )
}
