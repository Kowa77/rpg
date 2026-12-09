import { Injectable, signal } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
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
      const auth = getAuth(app);
      auth.onAuthStateChanged((user) => {
        this.user.set(user);
        this.status.set(user ? 'Perfil conectado' : 'Conectar perfil');
      });
      void getRedirectResult(auth)
        .then((result) => {
          if (result?.user) {
            this.user.set(result.user);
            this.status.set('Inicio con Google completado');
          }
        })
        .catch((error: unknown) => this.handleAuthError(error));
    }
  }

  async login(): Promise<void> {
    if (!this.ready()) {
      this.status.set('Firebase pendiente de configurar');
      return;
    }
    const auth = getAuth();
    this.status.set('Abriendo Google...');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithRedirect(auth, provider);
    } catch (error) {
      this.handleAuthError(error);
    }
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
    try {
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
    } catch (error) {
      this.status.set(this.firestoreError(error));
    }
  }

  async load(): Promise<SaveData | null> {
    const user = this.user();
    if (!this.ready() || !user) return null;
    try {
      const snapshot = await getDoc(doc(getFirestore(), 'players', user.uid));
      return snapshot.exists() ? (snapshot.data() as SaveData) : null;
    } catch (error) {
      this.status.set(this.firestoreError(error));
      return null;
    }
  }

  private handleAuthError(error: unknown): void {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    const messages: Record<string, string> = {
      'auth/unauthorized-domain': 'Dominio no autorizado en Firebase Authentication',
      'auth/operation-not-supported-in-this-environment': 'Google no está disponible en esta vista',
      'auth/popup-blocked': 'El navegador bloqueó la ventana de Google',
      'auth/popup-closed-by-user': 'Inicio cancelado',
      'auth/network-request-failed': 'Error de red al conectar con Google',
    };
    this.status.set(messages[code] || `Error de acceso: ${code || 'desconocido'}`);
  }

  private firestoreError(error: unknown): string {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (code === 'permission-denied') return 'Firebase bloqueó el guardado: revisa las reglas';
    if (code === 'unavailable') return 'Firestore no está disponible';
    return `Error al guardar/cargar: ${code || 'desconocido'}`;
  }
}
