export type CacheConfig = {
  sweep: 'auto' | 'manual',
  evictMillis: number,
  sleepMillis: number,
  // Evict games idle (untouched) for longer than this. <= 0 disables idle eviction.
  idleMillis: number,
  // Never evict games accessed within this many milliseconds, so in-flight requests keep using the cached game.
  recentAccessMillis: number,
}
