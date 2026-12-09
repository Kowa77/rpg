import { Injectable, signal } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { environment } from '../../environments/environment';

export type SaveData = {
  gold: number;
  potionCount: number;
  sword: boolean;
  shield: boolean;
  axe: boolean;
  bridgeSecretOpen: boolean;
  dungeonFloor: number;
};

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  readonly ready = signal(false);
  readonly user = signal<User | null>(null);
  readonly status = signal('Conectar perfil');

  constructor() {
    if (environment.firebase.apiKey !== 'YOUR_FIREBASE_API_KEY') {
      const app = getApps().length ? getApp() : initializeApp(environment.firebase);
      this.ready.set(true);
      getAuth(app).onAuthStateChanged((user) => this.user.set(user));
    }
  }

  async login(): Promise<void> {
    if (!this.ready()) {
      this.status.set('Firebase pendiente de configurar');
      return;
    }
    const auth = getAuth();
    await signInWithPopup(auth, new GoogleAuthProvider());
  }

  async logout(): Promise<void> {
    if (!this.ready()) return;
    await signOut(getAuth());
  }

  async save(data: SaveData): Promise<void> {
    const user = this.user();
    if (!this.ready() || !user) {
      this.status.set('Inicia sesión para guardar');
      return;
    }
    await setDoc(
      doc(getFirestore(), 'players', user.uid),
      {
        ...data,
        displayName: user.displayName,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    this.status.set('Progreso guardado');
  }

  async load(): Promise<SaveData | null> {
    const user = this.user();
    if (!this.ready() || !user) return null;
    const snapshot = await getDoc(doc(getFirestore(), 'players', user.uid));
    return snapshot.exists() ? (snapshot.data() as SaveData) : null;
  }
}
