let prismaSingleton: any
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

export async function getPrisma() {
  if (!prismaSingleton) {
    // Ensure Prisma uses binary engine instead of client
    if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
      process.env.PRISMA_CLIENT_ENGINE_TYPE = 'binary'
    }
    const adapter = new PrismaBetterSqlite3({
      url: process.env.DATABASE_URL || 'file:./dev.db',
    })
    const { PrismaClient } = await import('@prisma/client')
    prismaSingleton = new PrismaClient({
      adapter,
      log: ['query'],
    })
  }
  return prismaSingleton as import('@prisma/client').PrismaClient
}
