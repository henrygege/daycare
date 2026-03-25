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
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createChild, updateChild } from './actions'

interface Room {
  id: string
  name: string
}

interface Child {
  id: string
  firstName: string
  lastName: string
  dateOfBirth: Date
  roomId: string | null
  allergies: string | null
  medicalNotes: string | null
}

interface ChildDialogProps {
  mode: 'create' | 'edit'
  child?: Child
  rooms: Room[]
  trigger: React.ReactNode
}

function formatDateForInput(date: Date): string {
  return date.toISOString().split('T')[0]
}

export function ChildDialog({ mode, child, rooms, trigger }: ChildDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [roomId, setRoomId] = useState('')
  const [allergies, setAllergies] = useState('')
  const [medicalNotes, setMedicalNotes] = useState('')

  useEffect(() => {
    if (open && mode === 'edit' && child) {
      setFirstName(child.firstName)
      setLastName(child.lastName)
      setDateOfBirth(formatDateForInput(child.dateOfBirth))
      setRoomId(child.roomId ?? '')
      setAllergies(child.allergies ?? '')
      setMedicalNotes(child.medicalNotes ?? '')
    } else if (open && mode === 'create') {
      setFirstName('')
      setLastName('')
      setDateOfBirth('')
      setRoomId('')
      setAllergies('')
      setMedicalNotes('')
    }
  }, [open, mode, child])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const data = {
      firstName,
      lastName,
      dateOfBirth,
      roomId: roomId || undefined,
      allergies: allergies || undefined,
      medicalNotes: medicalNotes || undefined,
    }

    const result =
      mode === 'create' ? await createChild(data) : await updateChild(child!.id, data)

    setLoading(false)

    if (result.error) {
      toast.error(result.error)
      return
    }

    toast.success(mode === 'create' ? 'Child enrolled' : 'Child updated')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<span />} onClick={() => setOpen(true)}>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Enroll Child' : 'Edit Child'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dateOfBirth">Date of Birth</Label>
            <Input
              id="dateOfBirth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Room</Label>
            <Select value={roomId} onValueChange={(v) => setRoomId(v ?? '')}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a room..." />
              </SelectTrigger>
              <SelectContent>
                {rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    {room.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="allergies">Allergies</Label>
            <Textarea
              id="allergies"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="List any known allergies..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="medicalNotes">Medical Notes</Label>
            <Textarea
              id="medicalNotes"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Any relevant medical information..."
              rows={2}
            />
          </div>
          <DialogFooter showCloseButton>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : mode === 'create' ? 'Enroll' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
