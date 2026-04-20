import '@testing-library/jest-dom'
import React from 'react'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
})

vi.mock('framer-motion', async () => {
  const actual = await vi.importActual<typeof import('framer-motion')>('framer-motion')
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => React.createElement(React.Fragment, null, children),
    motion: new Proxy({} as any, {
      get: (_: any, tag: string) =>
        ({ children, ...props }: any) => {
          const { initial, animate, exit, transition, whileHover, whileTap, layout, ...rest } = props
          return React.createElement(tag, rest, children)
        },
    }),
  }
})
