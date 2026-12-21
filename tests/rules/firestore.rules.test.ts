/**
 * Правила Firestore в эмуляторе: чужой аккаунт и гость не читают и не пишут.
 * Вместо OWNER_UID подставляется тестовый UID; настоящий UID в тестах не нужен.
 */
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore'

const OWNER = 'owner-test-uid'
let env: RulesTestEnvironment

beforeAll(async () => {
  const rules = readFileSync('firestore.rules', 'utf8')
  if (!rules.includes("'OWNER_UID'") && !/uid == '[^']+'/.test(rules)) throw new Error('В правилах нет проверки владельца')
  env = await initializeTestEnvironment({
    projectId: 'demo-center',
    firestore: { rules: rules.replace(/uid == '[^']+'/, `uid == '${OWNER}'`), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(async () => env?.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'users', OWNER, 'plan', 'main'), { inc: 1 })
    await setDoc(doc(c.firestore(), 'users', 'stranger', 'plan', 'main'), { inc: 2 })
  })
})

describe('владелец', () => {
  it('читает и пишет свои данные', async () => {
    const db = env.authenticatedContext(OWNER).firestore()
    await assertSucceeds(getDoc(doc(db, 'users', OWNER, 'plan', 'main')))
    await assertSucceeds(setDoc(doc(db, 'users', OWNER, 'tx', 't1'), { type: 'out', amount: 1 }))
    await assertSucceeds(getDocs(collection(db, 'users', OWNER, 'tx')))
    await assertSucceeds(deleteDoc(doc(db, 'users', OWNER, 'tx', 't1')))
  })
  it('не пишет в чужую папку и в корень', async () => {
    const db = env.authenticatedContext(OWNER).firestore()
    await assertFails(setDoc(doc(db, 'users', 'stranger', 'plan', 'main'), { inc: 3 }))
    await assertFails(setDoc(doc(db, 'other', 'x'), { a: 1 }))
  })
})

describe('чужой аккаунт', () => {
  it('не читает и не пишет данные владельца', async () => {
    const db = env.authenticatedContext('stranger').firestore()
    await assertFails(getDoc(doc(db, 'users', OWNER, 'plan', 'main')))
    await assertFails(getDocs(collection(db, 'users', OWNER, 'tx')))
    await assertFails(setDoc(doc(db, 'users', OWNER, 'tx', 'x'), { amount: 1 }))
  })
  it('не читает и не пишет даже свою папку', async () => {
    const db = env.authenticatedContext('stranger').firestore()
    await assertFails(getDoc(doc(db, 'users', 'stranger', 'plan', 'main')))
    await assertFails(setDoc(doc(db, 'users', 'stranger', 'tx', 'x'), { amount: 1 }))
  })
})

describe('гость', () => {
  it('не читает и не пишет ничего', async () => {
    const db = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'users', OWNER, 'plan', 'main')))
    await assertFails(getDocs(collection(db, 'users', OWNER, 'tx')))
    await assertFails(setDoc(doc(db, 'users', OWNER, 'tx', 'x'), { amount: 1 }))
  })
})

describe('правила до внесения UID', () => {
  it('с заглушкой OWNER_UID база закрыта для всех', async () => {
    const closed = await initializeTestEnvironment({
      projectId: 'demo-center-closed',
      firestore: { rules: readFileSync('firestore.rules', 'utf8').replace(/uid == '[^']+'/, "uid == 'OWNER_UID'"), host: '127.0.0.1', port: 8080 },
    })
    try {
      const db = closed.authenticatedContext(OWNER).firestore()
      await assertFails(getDoc(doc(db, 'users', OWNER, 'plan', 'main')))
    } finally {
      await closed.cleanup()
    }
  })
})
