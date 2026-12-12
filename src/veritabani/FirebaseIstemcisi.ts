import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const firebaseUygulamasi = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(firebaseUygulamasi, firebaseConfig.firestoreDatabaseId);
export const firebaseVeritabani = db;
export const auth = getAuth(firebaseUygulamasi);

export const canliFirebaseAktifMi = (): boolean => {
  return Boolean(firebaseConfig.projectId && firebaseConfig.apiKey);
};

