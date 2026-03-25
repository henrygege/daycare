'use client'

import { useState } from 'react'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { assignTeacherToRoom, removeTeacherFromRoom } from './actions'

interface Room {
  id: string
  name: string
}

interface AssignRoomDialogProps {
  userId: string
  userName: string
  assignedRooms: Room[]
  allRooms: Room[]
}

export function AssignRoomDialog({
  userId,
  userName,
  assignedRooms,
  allRooms,
}: AssignRoomDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selectedRoomId, setSelectedRoomId] = useState('')

  const assignedRoomIds = new Set(assignedRooms.map((r) => r.id))
  const unassignedRooms = allRooms.filter((r) => !assignedRoomIds.has(r.id))

  async function handleAssign() {
    if (!selectedRoomId) return
    setLoading(true)
    const result = await assignTeacherToRoom(userId, selectedRoomId)
    setLoading(false)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Room assigned')
      setSelectedRoomId('')
    }
  }

  async function handleUnassign(roomId: string) {
    setLoading(true)
    const result = await removeTeacherFromRoom(userId, roomId)
    setLoading(false)
    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success('Room removed')
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<span />} onClick={() => setOpen(true)}>
        <Button variant="outline" size="sm">
          Manage Rooms
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage Rooms — {userName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {assignedRooms.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Currently Assigned</p>
              {assignedRooms.map((room) => (
                <div key={room.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <span className="text-sm">{room.name}</span>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={loading}
                    onClick={() => handleUnassign(room.id)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}

          {unassignedRooms.length > 0 && (
            <div className="space-y-2">
              <Label>Assign to Room</Label>
              <div className="flex gap-2">
                <Select value={selectedRoomId} onValueChange={(v) => setSelectedRoomId(v ?? '')}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select a room..." />
                  </SelectTrigger>
                  <SelectContent>
                    {unassignedRooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  disabled={!selectedRoomId || loading}
                  onClick={handleAssign}
                >
                  Assign
                </Button>
              </div>
            </div>
          )}

          {assignedRooms.length === 0 && unassignedRooms.length === 0 && (
            <p className="text-sm text-muted-foreground">No rooms available.</p>
          )}
        </div>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
