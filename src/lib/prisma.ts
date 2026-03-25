import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL
  if (!url) {
    // No database configured — return a proxy that silently returns empty results
    return new Proxy({} as PrismaClient, {
      get(_target, prop) {
        if (prop === '$connect' || prop === '$disconnect') return () => Promise.resolve()
        if (prop === '$transaction') return (fn: (tx: PrismaClient) => unknown) => fn(new Proxy({} as PrismaClient, { get: () => () => Promise.resolve(null) }))
        // Return a model proxy: .findMany → [], .findUnique → null, .count → 0, others → null
        return new Proxy({} as Record<string, () => Promise<unknown>>, {
          get(_t, method) {
            if (method === 'count') return () => Promise.resolve(0)
            if (method === 'findMany' || method === 'groupBy') return () => Promise.resolve([])
            return () => Promise.resolve(null)
          },
        })
      },
    })
  }
  const adapter = new PrismaPg({ connectionString: url })
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma || createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
