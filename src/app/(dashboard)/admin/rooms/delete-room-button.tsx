'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deleteRoom } from './actions'

interface DeleteRoomButtonProps {
  roomId: string
  roomName: string
}

export function DeleteRoomButton({ roomId, roomName }: DeleteRoomButtonProps) {
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete room "${roomName}"? This cannot be undone.`)) return
    setLoading(true)
    const result = await deleteRoom(roomId)
    setLoading(false)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Room deleted')
    }
  }

  return (
    <Button variant="destructive" size="sm" disabled={loading} onClick={handleDelete}>
      {loading ? 'Deleting...' : 'Delete'}
    </Button>
  )
}
