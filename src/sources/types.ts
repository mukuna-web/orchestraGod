export interface SourceLockEntry {
  readonly id: 'ecc' | 'gstack'
  readonly url: string
  readonly commit: string
  readonly license: 'MIT'
}

export interface SourceLock {
  readonly schemaVersion: '1.0'
  readonly sources: readonly SourceLockEntry[]
}
