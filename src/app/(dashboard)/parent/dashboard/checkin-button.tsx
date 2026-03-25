'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { checkInChild, checkOutChild } from './actions'
import { LogIn, LogOut } from 'lucide-react'

interface CheckinButtonProps {
  childId: string
  childName: string
  currentStatus: 'none' | 'in' | 'out'
}

export function CheckinButton({ childId, childName, currentStatus }: CheckinButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      if (currentStatus === 'none' || currentStatus === 'out') {
        const result = await checkInChild(childId)
        if (result.error) {
          toast.error(result.error)
        } else {
          toast.success(`${childName} checked in successfully`)
        }
      } else {
        const result = await checkOutChild(childId)
        if (result.error) {
          toast.error(result.error)
        } else {
          toast.success(`${childName} checked out successfully`)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  if (currentStatus === 'out') {
    return null
  }

  const isCheckIn = currentStatus === 'none'

  return (
    <Button
      onClick={handleClick}
      disabled={loading}
      size="lg"
      className="w-full"
      variant={isCheckIn ? 'default' : 'outline'}
    >
      {isCheckIn ? (
        <LogIn className="mr-2 size-4" />
      ) : (
        <LogOut className="mr-2 size-4" />
      )}
      {loading
        ? isCheckIn
          ? 'Checking in...'
          : 'Checking out...'
        : isCheckIn
          ? `Check In ${childName}`
          : `Check Out ${childName}`}
    </Button>
  )
}
