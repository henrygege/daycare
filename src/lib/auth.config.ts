import type { NextAuthConfig } from 'next-auth'

// Edge-compatible auth config — no Prisma, no Node.js-only dependencies.
// Used by middleware. Full config (with Prisma adapter) is in auth.ts.
export const authConfig: NextAuthConfig = {
  providers: [],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id
        session.user.role = token.role
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
}
