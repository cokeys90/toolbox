// Firestore REST 최소 클라이언트 (의존성 없음). 서비스 계정 JSON은 환경 변수 FIREBASE_SERVICE_ACCOUNT 로 받음
import { createSign } from 'node:crypto'

const b64 = (v) => Buffer.from(v).toString('base64url')

/** 서비스 계정으로 서명한 JWT를 액세스 토큰으로 바꿈 */
async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000)
  const body = [
    { alg: 'RS256', typ: 'JWT' },
    {
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    },
  ]
    .map((o) => b64(JSON.stringify(o)))
    .join('.')
  const jwt = `${body}.${createSign('RSA-SHA256').update(body).sign(sa.private_key, 'base64url')}`
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })
  if (!res.ok) throw new Error(`토큰 발급 실패 HTTP ${res.status}`)
  return (await res.json()).access_token
}

// 이 수집기는 문자열과 정수만 저장
const encode = (v) => (typeof v === 'string' ? { stringValue: v } : { integerValue: String(v) })
const decode = (v) => ('integerValue' in v ? Number(v.integerValue) : v.stringValue)

export async function openFirestore() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT)
    throw new Error('FIREBASE_SERVICE_ACCOUNT 가 없음. 로컬 시험은 --dry <폴더>')
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const api = `https://firestore.googleapis.com/v1/${root}`
  const headers = {
    Authorization: `Bearer ${await accessToken(sa)}`,
    'Content-Type': 'application/json',
  }
  const fail = async (what, res) => {
    const msg = (await res.json().catch(() => null))?.error?.message ?? ''
    throw new Error(`Firestore ${what} 실패 HTTP ${res.status} ${msg}`)
  }
  return {
    async get(p) {
      const res = await fetch(`${api}/${p}`, { headers })
      if (res.status === 404) {
        // 문서가 없는 404와 데이터베이스 자체가 없는 404를 구분
        const msg = (await res.json().catch(() => null))?.error?.message ?? ''
        if (/database/i.test(msg) && !/Document/.test(msg))
          throw new Error(`Firestore 없음: ${msg}`)
        return null
      }
      if (!res.ok) await fail('읽기', res)
      const { fields = {} } = await res.json()
      return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]))
    },
    /** 여러 문서를 한 번에. 적은 필드만 바뀌고 나머지는 유지 */
    async commit(docs) {
      const writes = Object.entries(docs).map(([p, data]) => ({
        update: {
          name: `${root}/${p}`,
          fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encode(v)])),
        },
        updateMask: { fieldPaths: Object.keys(data) },
      }))
      const res = await fetch(`${api}:commit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ writes }),
      })
      if (!res.ok) await fail('쓰기', res)
    },
  }
}
