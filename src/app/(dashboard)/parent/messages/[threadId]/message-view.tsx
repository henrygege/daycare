'use client'

import { useState, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  content: string
  senderId: string
  senderName: string
  createdAt: string
}

interface Props {
  threadId: string
  currentUserId: string
  initialMessages: Message[]
}

export function MessageView({ threadId, currentUserId, initialMessages }: Props) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const trimmed = content.trim()
    if (!trimmed) return

    setSending(true)

    // Optimistic update
    const optimisticMsg: Message = {
      id: `optimistic-${Date.now()}`,
      content: trimmed,
      senderId: currentUserId,
      senderName: 'You',
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticMsg])
    setContent('')

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, content: trimmed }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to send message')
      }

      // Replace optimistic message with real one
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimisticMsg.id
            ? {
                id: data.message.id,
                content: data.message.content,
                senderId: data.message.senderId,
                senderName: data.message.sender?.name ?? 'You',
                createdAt: data.message.createdAt,
              }
            : m
        )
      )
    } catch (err) {
      // Revert optimistic update
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id))
      setContent(trimmed)
      toast.error(err instanceof Error ? err.message : 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const form = e.currentTarget.closest('form')
      if (form) form.requestSubmit()
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-220px)]">
      <div className="flex-1 overflow-y-auto space-y-4 p-4 border rounded-lg bg-muted/20">
        {messages.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-8">
            No messages yet. Say hello!
          </p>
        )}
        {messages.map((message) => {
          const isOwn = message.senderId === currentUserId
          return (
            <div
              key={message.id}
              className={cn('flex flex-col max-w-[75%]', isOwn ? 'ml-auto items-end' : 'items-start')}
            >
              <div
                className={cn(
                  'px-4 py-2 rounded-2xl text-sm',
                  isOwn
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-card border rounded-bl-sm'
                )}
              >
                {message.content}
              </div>
              <p className="text-xs text-muted-foreground mt-1 px-1">
                {isOwn ? 'You' : message.senderName} ·{' '}
                {new Date(message.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 mt-4">
        <Textarea
          placeholder="Type a message... (Enter to send, Shift+Enter for newline)"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={3}
          className="resize-none flex-1"
          disabled={sending}
        />
        <Button type="submit" disabled={sending || !content.trim()} className="self-end">
          {sending ? 'Sending...' : 'Send'}
        </Button>
      </form>
    </div>
  )
}
