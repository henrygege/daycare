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
import { saveReport } from './actions'
import type { Mood } from '@prisma/client'

interface ReportFormProps {
  childId: string
  existing?: {
    mood: Mood
    mealsEaten: string | null
    napDuration: number | null
    diaperChanges: number | null
    activities: string | null
    notes: string | null
  } | null
}

const moodOptions: { value: Mood; label: string }[] = [
  { value: 'HAPPY', label: '😊 Happy' },
  { value: 'NEUTRAL', label: '😐 Neutral' },
  { value: 'SAD', label: '😢 Sad' },
  { value: 'FUSSY', label: '😠 Fussy' },
]

export function ReportForm({ childId, existing }: ReportFormProps) {
  const [mood, setMood] = useState<string>(existing?.mood ?? '')
  const [mealsEaten, setMealsEaten] = useState(existing?.mealsEaten ?? '')
  const [napDuration, setNapDuration] = useState(
    existing?.napDuration != null ? String(existing.napDuration) : ''
  )
  const [diaperChanges, setDiaperChanges] = useState(
    existing?.diaperChanges != null ? String(existing.diaperChanges) : ''
  )
  const [activities, setActivities] = useState(existing?.activities ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!mood) {
      toast.error('Please select a mood')
      return
    }
    setLoading(true)
    try {
      const result = await saveReport(childId, {
        mood,
        mealsEaten: mealsEaten || undefined,
        napDuration: napDuration ? parseInt(napDuration, 10) : undefined,
        diaperChanges: diaperChanges ? parseInt(diaperChanges, 10) : undefined,
        activities: activities || undefined,
        notes: notes || undefined,
      })
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Daily report saved')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="mood">Mood</Label>
        <Select value={mood} onValueChange={(val) => setMood(val ?? '')}>
          <SelectTrigger id="mood" className="w-full">
            <SelectValue placeholder="Select mood..." />
          </SelectTrigger>
          <SelectContent>
            {moodOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="mealsEaten">Meals Eaten</Label>
        <Textarea
          id="mealsEaten"
          placeholder="What did they eat today?"
          value={mealsEaten}
          onChange={(e) => setMealsEaten(e.target.value)}
          rows={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="napDuration">Nap Duration (minutes)</Label>
          <Input
            id="napDuration"
            type="number"
            min={0}
            placeholder="e.g. 90"
            value={napDuration}
            onChange={(e) => setNapDuration(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diaperChanges">Diaper Changes</Label>
          <Input
            id="diaperChanges"
            type="number"
            min={0}
            placeholder="e.g. 3"
            value={diaperChanges}
            onChange={(e) => setDiaperChanges(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="activities">Activities</Label>
        <Textarea
          id="activities"
          placeholder="What activities did they do?"
          value={activities}
          onChange={(e) => setActivities(e.target.value)}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Additional Notes</Label>
        <Textarea
          id="notes"
          placeholder="Any other notes for the parent..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>

      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading ? 'Saving...' : 'Save Report'}
      </Button>
    </form>
  )
}
