'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { deactivateChild } from '../actions'

interface DeactivateButtonProps {
  childId: string
  childName: string
  isActive: boolean
}

export function DeactivateButton({ childId, childName, isActive }: DeactivateButtonProps) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  if (!isActive) {
    return (
      <Button variant="outline" size="sm" disabled>
        Inactive
      </Button>
    )
  }

  async function handleDeactivate() {
    if (!confirm(`Deactivate ${childName}? They will no longer appear as active.`)) return
    setLoading(true)
    const result = await deactivateChild(childId)
    setLoading(false)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Child deactivated')
      router.push('/admin/children')
    }
  }

  return (
    <Button variant="destructive" size="sm" disabled={loading} onClick={handleDeactivate}>
      {loading ? 'Deactivating...' : 'Deactivate'}
    </Button>
  )
}
