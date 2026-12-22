import { client } from "../../database/redis.connection.js"

interface SetCacheParams {
  key: string
  value: unknown
  ttl?: number
}

interface KeyParams {
  key: string
}

interface IncrByParams {
  key: string
  incr?: number
}

interface ExpireParams {
  key: string
  ttl: number
}

interface DelParams {
  keys: string | string[]
}

interface PrefixParams {
  prefix: string
}

export const set = async ({ key, value, ttl }: SetCacheParams): Promise<string | null> => {
  const serialized = typeof value !== "string" ? JSON.stringify(value) : value
  if (ttl !== undefined) {
    return await client.set(key, serialized, { EX: ttl })
  }
  return await client.set(key, serialized)
}

export const get = async <T = any>({ key }: KeyParams): Promise<T | null> => {
  const raw = await client.get(key)
  if (raw === null) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return raw as unknown as T
  }
}

export const incrBy = async ({ key, incr = 1 }: IncrByParams): Promise<number> => {
  return await client.incrBy(key, incr)
}

export const ttl = async ({ key }: KeyParams): Promise<number> => {
  return await client.ttl(key)
}

export const expire = async ({ key, ttl }: ExpireParams): Promise<boolean> => {
  return (await client.expire(key, ttl)) === 1
}

export const exists = async ({ key }: KeyParams): Promise<number> => {
  return await client.exists(key)
}

export const del = async ({ keys }: DelParams): Promise<number> => {
  return await client.del(keys)
}

export const keys = async ({ prefix }: PrefixParams): Promise<string[]> => {
  const res = await client.keys(`${prefix}*`)
  console.log(res)
  return res
}

export const delByPrefix = async ({ prefix }: PrefixParams): Promise<number> => {
  const data = await keys({ prefix })
  console.log(data)
  if (data.length === 0) return 0
  return await client.del(data)
}
