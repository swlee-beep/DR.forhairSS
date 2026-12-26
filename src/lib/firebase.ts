import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyBZ-aNUxhRAdE0Cdp1XvFGdFzJcWENcWUU',
  authDomain: 'drforhair-chart.firebaseapp.com',
  projectId: 'drforhair-chart',
  storageBucket: 'drforhair-chart.firebasestorage.app',
  messagingSenderId: '941895997270',
  appId: '1:941895997270:web:dcdde3995e75baf6ada8f7',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

let connectionChecked = false;

/**
 * Lightweight startup check to detect offline or misconfigured Firebase settings early.
 */
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
    }
  }
}

void testConnection();
