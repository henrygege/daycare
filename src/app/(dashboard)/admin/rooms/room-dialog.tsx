'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createRoom, updateRoom } from './actions'

interface Room {
  id: string
  name: string
  ageRange: string
  capacity: number
}

interface RoomDialogProps {
  mode: 'create' | 'edit'
  room?: Room
  trigger: React.ReactNode
}

export function RoomDialog({ mode, room, trigger }: RoomDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [ageRange, setAgeRange] = useState('')
  const [capacity, setCapacity] = useState('')

  useEffect(() => {
    if (open && mode === 'edit' && room) {
      setName(room.name)
      setAgeRange(room.ageRange)
      setCapacity(String(room.capacity))
    } else if (open && mode === 'create') {
      setName('')
      setAgeRange('')
      setCapacity('')
    }
  }, [open, mode, room])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const data = { name, ageRange, capacity: Number(capacity) }

    const result =
      mode === 'create'
        ? await createRoom(data)
        : await updateRoom(room!.id, data)

    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(mode === 'create' ? 'Room created' : 'Room updated')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<span />} onClick={() => setOpen(true)}>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create Room' : 'Edit Room'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Room Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sunflower Room"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ageRange">Age Range</Label>
            <Input
              id="ageRange"
              value={ageRange}
              onChange={(e) => setAgeRange(e.target.value)}
              placeholder="e.g. 2-3 years"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="capacity">Capacity</Label>
            <Input
              id="capacity"
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="e.g. 12"
              required
            />
          </div>
          <DialogFooter showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : mode === 'create' ? 'Create' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
