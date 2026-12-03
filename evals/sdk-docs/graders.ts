import { defineGrader } from 'reeval'

/** Passes when `src/<key>.ts` imports `@acme/sdk`. */
export const usesSdk = defineGrader<{ key: string }>('uses-sdk', {
  files: ['src/*.ts'],
  grade: async (c) => /@acme\/sdk/.test((await c.readFile(`src/${c.case.key}.ts`)) ?? ''),
})
