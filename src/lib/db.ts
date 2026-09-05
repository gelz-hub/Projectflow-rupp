import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () =>
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? [] : ['query'],
    // Never return the password hash by default. The two call sites that
    // legitimately need it (login, self-service password change) opt back in
    // explicitly with `omit: { password: false }`.
    omit: {
      user: { password: true },
    },
  })

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof prismaClientSingleton> | undefined
}

export const db = globalForPrisma.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
