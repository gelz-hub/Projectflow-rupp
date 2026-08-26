import { initializeApp, getApps, cert, type App } from 'firebase-admin/app'

let adminApp: App | null = null

/**
 * Lazily initializes the Firebase Admin SDK. Not called anywhere yet —
 * this is scaffolding for a future migration (Auth/Firestore/Storage),
 * kept separate from the client SDK in src/lib/firebase.ts.
 */
export function getFirebaseAdminApp(): App {
  if (adminApp) return adminApp
  if (getApps().length) {
    adminApp = getApps()[0]
    return adminApp
  }
  adminApp = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  })
  return adminApp
}
