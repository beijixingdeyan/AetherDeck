/**
 * 确定性伪随机数工具 —— 使演示数据在每次启动时一致（利于测试与截图）。
 * 纯函数实现，不依赖任何外部状态。
 */

/** mulberry32 —— 快速、可复现的 PRNG */
export function createRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  const idx = Math.floor(rng() * items.length)
  return items[idx] ?? items[0]!
}

export function intBetween(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min
}

export function chance(rng: () => number, p: number): boolean {
  return rng() < p
}

/** 以指定步长（分钟）生成时间序列 */
export function seriesFor(
  seed: number,
  points: number,
  stepMinutes: number,
  base: number,
  amplitude: number,
  drift = 0,
): Array<{ ts: string; value: number }> {
  const rng = createRandom(seed)
  const now = Date.now()
  const out: Array<{ ts: string; value: number }> = []
  let v = base
  for (let i = points; i > 0; i--) {
    const t = now - i * stepMinutes * 60_000
    v += (rng() - 0.48) * amplitude + drift
    v = Math.max(0, v)
    out.push({ ts: new Date(t).toISOString(), value: Math.round(v * 100) / 100 })
  }
  return out
}
