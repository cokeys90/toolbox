import test from 'node:test'
import assert from 'node:assert/strict'
import { arrange, moveTo } from './order.ts'

test('저장된 순서를 지키고 없어진 품목은 빼고 새 품목은 뒤에 붙임', () => {
  assert.deepEqual(arrange(['a', 'b', 'c', 'd'], ['c', 'x', 'a', 'c']), ['c', 'a', 'b', 'd'])
  assert.deepEqual(arrange(['a', 'b'], { a: 1 }), ['a', 'b'])
})

test('앞뒤 어느 쪽으로 옮겨도 놓은 자리에 들어감', () => {
  assert.deepEqual(moveTo(['a', 'b', 'c', 'd'], 'a', 'c'), ['b', 'c', 'a', 'd'])
  assert.deepEqual(moveTo(['a', 'b', 'c', 'd'], 'd', 'b'), ['a', 'd', 'b', 'c'])
})
