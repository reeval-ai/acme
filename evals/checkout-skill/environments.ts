// #region checkout-skill-environments
import { starter } from '../environments.ts'

/** `starter` plus the `acme-sdk` skill. */
export const withAcmeSkill = starter.extend('starter-skill', ({ skill }) => ({
  skills: [skill.local('../fixtures/skills/acme-sdk')],
}))
// #endregion
