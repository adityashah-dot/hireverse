/**
 * Background jobs: resume parsing, emails, and skills-test generation.
 *
 * Two modes, chosen automatically:
 *  - Redis mode: REDIS_URL is set and reachable. Jobs go to BullMQ and the `pnpm worker`
 *    process runs them, with retries.
 *  - Inline mode: no REDIS_URL (or QUEUE_MODE=inline, or Redis is unreachable). The job runs
 *    right after the HTTP response is sent, using Next.js `after()`. This needs no extra
 *    services, and it's how jobs run on Vercel when no separate worker is deployed.
 */
import type { AssessmentGenerationJob } from '@/lib/queue/types'

export type { AssessmentGenerationJob } from '@/lib/queue/types'

const REDIS_TIMEOUT_MS = 3000
const warned = new Set<string>()
function warnOnce(key: string, message: string) {
  if (!warned.has(key)) {
    warned.add(key)
    console.warn(message)
  }
}

export function queueMode(): 'redis' | 'inline' {
  if (process.env.QUEUE_MODE === 'inline') return 'inline'
  if (process.env.QUEUE_MODE === 'redis') return 'redis'
  return process.env.REDIS_URL ? 'redis' : 'inline'
}

type QueueName = 'resume-processing' | 'email-sending' | 'assessment-generation'
let queues: Partial<Record<QueueName, import('bullmq').Queue>> | null = null
let redisBroken = false

async function getQueue(name: QueueName) {
  if (redisBroken) return null
  if (!queues) {
    try {
      const [{ Queue }, { default: IORedis }] = await Promise.all([import('bullmq'), import('ioredis')])
      const url = process.env.REDIS_URL || 'redis://localhost:6379'
      const connection = new IORedis(url, {
        maxRetriesPerRequest: null,
        enableOfflineQueue: false,
        connectTimeout: REDIS_TIMEOUT_MS,
        tls: url.startsWith('rediss://') ? {} : undefined,
      })
      connection.on('error', (err) => warnOnce('redis', `[Queue] Redis error: ${err.message}. Falling back to inline jobs.`))
      queues = {
        'resume-processing': new Queue('resume-processing', { connection }),
        'email-sending': new Queue('email-sending', { connection }),
        'assessment-generation': new Queue('assessment-generation', { connection }),
      }
    } catch (err) {
      redisBroken = true
      warnOnce('redis-init', `[Queue] Could not start Redis queues: ${(err as Error).message}. Using inline jobs.`)
      return null
    }
  }
  return queues[name] ?? null
}

/** Runs a job after the response is sent (or straight away outside a request, e.g. in scripts). */
async function runInline(label: string, fn: () => Promise<unknown>) {
  const task = async () => {
    try {
      await fn()
    } catch (err) {
      console.error(`[Queue:inline] ${label} failed:`, err)
    }
  }
  try {
    const { after } = await import('next/server')
    after(task)
  } catch {
    // Not inside a Next.js request (scripts, tests): run now
    await task()
  }
}

async function enqueue(
  name: QueueName,
  jobName: string,
  data: unknown,
  opts: { attempts: number; backoff: { type: 'exponential'; delay: number } },
  inline: () => Promise<unknown>,
) {
  if (queueMode() === 'redis') {
    const q = await getQueue(name)
    if (q) {
      try {
        await Promise.race([
          q.add(jobName, data, opts),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Redis timed out')), REDIS_TIMEOUT_MS)),
        ])
        return
      } catch (err) {
        warnOnce(`add-${name}`, `[Queue] Couldn't add to ${name} (${(err as Error).message}). Running inline instead.`)
      }
    }
  }
  await runInline(`${name}:${jobName}`, inline)
}

export async function queueResumeProcessing(candidateId: string) {
  await enqueue(
    'resume-processing',
    'process-resume',
    { candidateId },
    { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    async () => (await import('@/lib/queue/handlers')).handleResumeJob({ candidateId }),
  )
}

export async function queueEmail(type: string, data: Record<string, any>) {
  await enqueue(
    'email-sending',
    type,
    data,
    { attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
    async () => (await import('@/lib/queue/handlers')).handleEmailJob(type, data),
  )
}

export async function queueAssessmentGeneration(data: AssessmentGenerationJob) {
  await enqueue(
    'assessment-generation',
    'generate-assessment',
    data,
    { attempts: 2, backoff: { type: 'exponential', delay: 5000 } },
    async () => (await import('@/lib/queue/handlers')).handleAssessmentJob(data),
  )
}
