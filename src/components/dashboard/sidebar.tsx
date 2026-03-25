'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { Role } from '@prisma/client'
import {
  LayoutDashboard,
  DoorOpen,
  Users,
  Baby,
  UserRound,
  Megaphone,
  Calendar,
  BarChart3,
  ClipboardList,
  BookOpen,
  MessageSquare,
  Bell,
} from 'lucide-react'

interface NavItem {
  label: string
  href: string
  icon: React.ReactNode
}

const adminLinks: NavItem[] = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: <LayoutDashboard className="size-4" /> },
  { label: 'Rooms', href: '/admin/rooms', icon: <DoorOpen className="size-4" /> },
  { label: 'Staff', href: '/admin/staff', icon: <Users className="size-4" /> },
  { label: 'Children', href: '/admin/children', icon: <Baby className="size-4" /> },
  { label: 'Parents', href: '/admin/parents', icon: <UserRound className="size-4" /> },
  { label: 'Announcements', href: '/admin/announcements', icon: <Megaphone className="size-4" /> },
  { label: 'Events', href: '/admin/events', icon: <Calendar className="size-4" /> },
  { label: 'Reports', href: '/admin/reports', icon: <BarChart3 className="size-4" /> },
  { label: 'Audit Log', href: '/admin/audit-log', icon: <ClipboardList className="size-4" /> },
]

const teacherLinks: NavItem[] = [
  { label: 'My Room', href: '/teacher/room', icon: <BookOpen className="size-4" /> },
  { label: 'Messages', href: '/teacher/messages', icon: <MessageSquare className="size-4" /> },
  { label: 'Notifications', href: '/teacher/notifications', icon: <Bell className="size-4" /> },
]

const parentLinks: NavItem[] = [
  { label: 'My Children', href: '/parent/children', icon: <Baby className="size-4" /> },
  { label: 'Messages', href: '/parent/messages', icon: <MessageSquare className="size-4" /> },
  { label: 'Notifications', href: '/parent/notifications', icon: <Bell className="size-4" /> },
]

interface SidebarProps {
  role: Role
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()

  const links =
    role === 'ADMIN' ? adminLinks : role === 'TEACHER' ? teacherLinks : parentLinks

  return (
    <aside className="flex h-full w-56 flex-col border-r bg-card">
      <div className="flex h-14 items-center border-b px-4">
        <span className="text-sm font-semibold text-foreground">Little Stars Daycare</span>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        <ul className="space-y-0.5">
          {links.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {item.icon}
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>
  )
}
