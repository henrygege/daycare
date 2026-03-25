'use client'

import { useState } from 'react'
import { toast } from 'sonner'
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
import { createIncidentReport } from './actions'

interface IncidentFormProps {
  childId: string
  onSuccess?: () => void
}

export function IncidentForm({ childId, onSuccess }: IncidentFormProps) {
  const todayStr = new Date().toISOString().split('T')[0]
  const [description, setDescription] = useState('')
  const [severity, setSeverity] = useState('LOW')
  const [date, setDate] = useState(todayStr)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) {
      toast.error('Description is required')
      return
    }
    setLoading(true)
    try {
      const result = await createIncidentReport(childId, { description, severity, date })
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Incident report submitted')
        setDescription('')
        setSeverity('LOW')
        setDate(todayStr)
        onSuccess?.()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="description">Description <span className="text-destructive">*</span></Label>
        <Textarea
          id="description"
          placeholder="Describe what happened..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="severity">Severity</Label>
          <Select value={severity} onValueChange={(val) => setSeverity(val ?? 'LOW')}>
            <SelectTrigger id="severity" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LOW">Low</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading ? 'Submitting...' : 'Submit Incident Report'}
      </Button>
    </form>
  )
}
