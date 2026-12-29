export interface LogEntry {
  level: 'info' | 'warn' | 'error'
  message: string
  /** The error itself. Its message and stack are kept; keys and personal details are removed. */
  error?: unknown
  requestId?: string
  method?: string
  path?: string
  status?: number
  durationMs?: number
}

export interface LoggingAdapter {
  readonly provider: string
  /** Notes something. It never throws and never slows the page. */
  log: (entry: LogEntry) => void
  /** Sends what is waiting. Called before a request ends. It never throws. */
  flush: () => Promise<void>
}
