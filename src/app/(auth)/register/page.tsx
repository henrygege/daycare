import { prisma } from '@/lib/prisma'
import { RegisterForm } from './register-form'

interface RegisterPageProps {
  searchParams: Promise<{ token?: string }>
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams
  const token = params.token

  if (!token) {
    return (
      <div className="w-full max-w-md rounded-xl bg-card px-8 py-10 text-center ring-1 ring-foreground/10">
        <p className="text-base font-medium text-destructive">
          This invite link is invalid or has expired.
        </p>
      </div>
    )
  }

  const invite = await prisma.invite.findUnique({
    where: { token },
  })

  const isValid = invite && !invite.usedAt && invite.expiresAt > new Date()

  if (!isValid) {
    return (
      <div className="w-full max-w-md rounded-xl bg-card px-8 py-10 text-center ring-1 ring-foreground/10">
        <p className="text-base font-medium text-destructive">
          This invite link is invalid or has expired.
        </p>
      </div>
    )
  }

  return (
    <RegisterForm
      inviteToken={invite.token}
      inviteEmail={invite.email}
      inviteRole={invite.role}
    />
  )
}
