// #region skill-environments
import { baseline } from '../environments.ts'

/** The starter project with a failing `test/catalog.test.ts` and no `GET /api/catalog` yet. */
export const catalog = baseline.extend('catalog', ({ file }) => ({
  files: {
    'src/app.ts': file('./fixtures/catalog/app.ts'),
    'src/catalog.ts': file('./fixtures/catalog/catalog.ts'),
    'src/checkout.ts': file('./fixtures/catalog/checkout.ts'),
    'test/catalog.test.ts': file('./fixtures/catalog/catalog.test.ts'),
  },
}))

/** `catalog` plus the `acme-sdk` skill. */
export const withSkill = catalog.extend('catalog-skill', ({ skill }) => ({
  skills: [skill.local('../fixtures/skills/acme-sdk')],
}))

/** `withSkill` plus `CI=true`. */
export const withCi = withSkill.extend('catalog-skill-ci', {
  env: { CI: 'true' },
})
// #endregion
