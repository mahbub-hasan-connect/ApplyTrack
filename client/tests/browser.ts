import { registerHooks } from 'node:module'
import { extname } from 'node:path'

// What the website's own files expect from a browser and from Vite, so they can run in Node without extra packages.

/** Each item is a property of its own, so Object.keys lists the items, as in a browser. */
class MemoryStorage {
  [key: string]: unknown
  getItem(key: string) { return Object.hasOwn(this, key) ? this[key] : null }
  setItem(key: string, value: string) { this[key] = value }
  removeItem(key: string) { delete this[key] }
  clear() { for (const key of Object.keys(this)) delete this[key] }
}
Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true })

// Vite finds './session' without its ending. Node wants './session.ts'.
registerHooks({
  resolve: (name, context, next) => next(name.startsWith('.') && extname(name) === '' ? `${name}.ts` : name, context),
})
