'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface Room {
  id: string
  name: string
}

interface Child {
  id: string
  firstName: string
  lastName: string
}

interface Props {
  rooms: Room[]
  children: Child[]
  currentRoomId?: string
  currentChildId?: string
  currentDateFrom?: string
  currentDateTo?: string
}

export function FilterForm({
  rooms,
  children,
  currentRoomId,
  currentChildId,
  currentDateFrom,
  currentDateTo,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const updateParams = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString())
      for (const [key, value] of Object.entries(updates)) {
        if (value) {
          params.set(key, value)
        } else {
          params.delete(key)
        }
      }
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams]
  )

  function handleRoomChange(value: string | null) {
    updateParams({ roomId: !value || value === 'all' ? '' : value })
  }

  function handleChildChange(value: string | null) {
    updateParams({ childId: !value || value === 'all' ? '' : value })
  }

  function handleDateFromChange(e: React.ChangeEvent<HTMLInputElement>) {
    updateParams({ dateFrom: e.target.value })
  }

  function handleDateToChange(e: React.ChangeEvent<HTMLInputElement>) {
    updateParams({ dateTo: e.target.value })
  }

  function handleReset() {
    router.push(pathname)
  }

  return (
    <div className="flex flex-wrap gap-4 items-end p-4 border rounded-lg bg-muted/20">
      <div className="space-y-1">
        <Label>Room</Label>
        <Select value={currentRoomId ?? 'all'} onValueChange={handleRoomChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Rooms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Rooms</SelectItem>
            {rooms.map((room) => (
              <SelectItem key={room.id} value={room.id}>
                {room.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label>Child</Label>
        <Select value={currentChildId ?? 'all'} onValueChange={handleChildChange}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Children" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Children</SelectItem>
            {children.map((child) => (
              <SelectItem key={child.id} value={child.id}>
                {child.firstName} {child.lastName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label htmlFor="dateFrom">Date From</Label>
        <Input
          id="dateFrom"
          type="date"
          defaultValue={currentDateFrom ?? ''}
          onChange={handleDateFromChange}
          className="w-40"
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="dateTo">Date To</Label>
        <Input
          id="dateTo"
          type="date"
          defaultValue={currentDateTo ?? ''}
          onChange={handleDateToChange}
          className="w-40"
        />
      </div>

      <Button type="button" variant="outline" onClick={handleReset}>
        Reset
      </Button>
    </div>
  )
}
