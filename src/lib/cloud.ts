import type { SpecValidation, TactoSpec } from '../platform/compiler.ts'

export type CloudStatus = { enabled: boolean; configured: boolean; authentication: 'optional'; transport: 'same-origin' }
export type CloudUser = { id: string; email: string }
export type CloudSubscription = { planId: string; status: string; currentPeriodEnd: string | null; cancelAtPeriodEnd?: boolean }
export type CloudAccount = {
  userId: string
  planId: string
  monthlyCredits: number
  dailyCreditCap: number
  creditsRemaining: number
  creditsSpent: number
  charges: number
  cycleStartedAt: string
  subscription: CloudSubscription
}
export type CloudSession = { user: CloudUser; account: CloudAccount; specs?: SpecSummary[] }
export type SignUpResult = CloudSession | { ok: true; confirmationRequired: true; user: CloudUser | null }
export type SpecSummary = { id: string; name: string; prompt: string; revision: number; created_at: string; updated_at: string }
export type StoredSpec = SpecSummary & { user_id: string; spec: TactoSpec }
export type CompileSpecResult = { costUsd: number; spec: TactoSpec; validation: SpecValidation }
export type SpecExport = { specId: string; name: string; revision: number; install: string; files: Record<string, string>; validation: SpecValidation }

export class CloudRequestError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.status = status
    if (code) this.code = code
  }
}

export async function postJson<T>(path: string, payload: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  })
  const text = await response.text()
  let data: { error?: string; code?: string } | null = null
  if (text) {
    try { data = JSON.parse(text) as { error?: string; code?: string } } catch { data = null }
  }
  if (!response.ok) throw new CloudRequestError(data?.error ?? `Request failed with HTTP ${response.status}.`, response.status, data?.code)
  return data as T
}
export const cloud = <T>(action: string, payload: Record<string, unknown> = {}) => postJson<T>('/api/cloud', { action, ...payload })
export const engine = <T>(payload: Record<string, unknown>) => postJson<T>('/api/engine', payload)
export const errorMessage = (error: unknown, fallback = 'Something went wrong. Try again.') => error instanceof Error && error.message ? error.message : fallback
export const errorStatus = (error: unknown) => error instanceof CloudRequestError ? error.status : 0
