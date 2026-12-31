import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { getDashboardGreeting } from '../src/utils/userDisplay.js'

describe('getDashboardGreeting', () => {
  it('greets with trimmed firstName when available', () => {
    assert.equal(
      getDashboardGreeting({ firstName: 'Subham', lastName: 'Satyajit' }),
      'Welcome, Subham'
    )
    assert.equal(
      getDashboardGreeting({ firstName: '  Ada  ', lastName: 'Lovelace' }),
      'Welcome, Ada'
    )
  })

  it('falls back to trimmed lastName when firstName is missing, empty, or whitespace', () => {
    assert.equal(
      getDashboardGreeting({ firstName: '', lastName: 'Lovelace' }),
      'Welcome, Lovelace'
    )
    assert.equal(
      getDashboardGreeting({ firstName: '   ', lastName: '  Hopper ' }),
      'Welcome, Hopper'
    )
    assert.equal(
      getDashboardGreeting({ firstName: null, lastName: 'Turing' }),
      'Welcome, Turing'
    )
  })

  it('falls back to Welcome to FlowMind when both names are unavailable and never uses email', () => {
    assert.equal(
      getDashboardGreeting({
        firstName: '',
        lastName: '   ',
        email: 'user@flowmind.dev',
      }),
      'Welcome to FlowMind'
    )
    assert.equal(
      getDashboardGreeting({ email: 'alice@example.com' }),
      'Welcome to FlowMind'
    )
    assert.equal(getDashboardGreeting(null), 'Welcome to FlowMind')
    assert.equal(getDashboardGreeting(undefined), 'Welcome to FlowMind')
  })
})
