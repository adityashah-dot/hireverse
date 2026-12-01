/**
 * BullMQ worker: run with `pnpm worker` alongside the app when REDIS_URL is set.
 * Without Redis, the same handlers run inline after each request (see lib/queue/index.ts).
 */
import { Worker } from 'bullmq'
import IORedis from 'ioredis'
import { logger } from '@/lib/logger'
import { handleResumeJob, handleEmailJob, handleAssessmentJob } from '@/lib/queue/handlers'

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379'
const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  tls: redisUrl.startsWith('rediss://') ? {} : undefined,
})

new Worker('resume-processing', async (job) => handleResumeJob(job.data), { connection })
new Worker('email-sending', async (job) => handleEmailJob(job.name, job.data), { connection })
new Worker('assessment-generation', async (job) => handleAssessmentJob(job.data), { connection })

logger.info('Workers started', { workers: ['resume-processing', 'email-sending', 'assessment-generation'] })
