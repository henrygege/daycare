'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface Teacher {
  id: string
  name: string | null
}

interface Child {
  id: string
  firstName: string
  lastName: string
  roomId: string | null
  room: {
    roomTeachers: {
      user: Teacher
    }[]
  } | null
}

interface Guardianship {
  child: Child
}

interface Props {
  guardianships: Guardianship[]
}

export function NewThreadDialog({ guardianships }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [selectedChildId, setSelectedChildId] = useState<string>('')
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  const children = guardianships.map((g) => g.child)

  const selectedChild = children.find((c) => c.id === selectedChildId)
  const teachers: Teacher[] =
    selectedChild?.room?.roomTeachers.map((rt) => rt.user) ?? []

  function handleChildChange(value: string) {
    setSelectedChildId(value)
    setSelectedTeacherId('')
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!selectedChildId || !selectedTeacherId) {
      toast.error('Please select a child and teacher')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/messages/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId: selectedChildId, teacherId: selectedTeacherId }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create thread')
      }

      setOpen(false)
      router.push(`/parent/messages/${data.threadId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>New Conversation</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Start a Conversation</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Child</Label>
            <Select value={selectedChildId} onValueChange={(v) => handleChildChange(v ?? '')}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a child" />
              </SelectTrigger>
              <SelectContent>
                {children.map((child) => (
                  <SelectItem key={child.id} value={child.id}>
                    {child.firstName} {child.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Teacher</Label>
            <Select
              value={selectedTeacherId}
              onValueChange={(v) => setSelectedTeacherId(v ?? '')}
              disabled={!selectedChildId || teachers.length === 0}
            >
              <SelectTrigger className="w-full">
                <SelectValue
                  placeholder={
                    !selectedChildId
                      ? 'Select a child first'
                      : teachers.length === 0
                      ? 'No teachers assigned'
                      : 'Select a teacher'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {teachers.map((teacher) => (
                  <SelectItem key={teacher.id} value={teacher.id}>
                    {teacher.name ?? 'Unknown Teacher'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !selectedChildId || !selectedTeacherId}>
              {submitting ? 'Starting...' : 'Start Conversation'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
