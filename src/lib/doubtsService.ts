import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';
import type { AnalysisResult, ChatMessage, DoubtRecord, SkillLevel } from '../types/clario';

export function createDoubtId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `doubt_${Date.now()}_${rand}`;
}

function sortDoubtsByUpdatedAtDesc(items: DoubtRecord[]): DoubtRecord[] {
  return [...items].sort((a, b) => {
    const aMs = (a.updatedAt as { toMillis?: () => number } | null)?.toMillis?.() ?? 0;
    const bMs = (b.updatedAt as { toMillis?: () => number } | null)?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}

export function subscribeToDoubts(
  uid: string,
  onData: (doubts: DoubtRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/doubts`;
  let activeUnsub: (() => void) | null = null;
  let cancelled = false;

  const primaryQuery = query(
    collection(db, 'users', uid, 'doubts'),
    where('ownerId', '==', uid),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );

  const attachFallback = () => {
    if (cancelled) return;
    const fallbackQuery = query(
      collection(db, 'users', uid, 'doubts'),
      where('ownerId', '==', uid),
      limit(50)
    );
    activeUnsub = onSnapshot(
      fallbackQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => d.data() as DoubtRecord);
        onData(sortDoubtsByUpdatedAtDesc(items));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  };

  activeUnsub = onSnapshot(
    primaryQuery,
    (snapshot) => {
      const items: DoubtRecord[] = snapshot.docs.map((d) => d.data() as DoubtRecord);
      onData(items);
    },
    (error) => {
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      if (code === 'failed-precondition' || /requires an index/i.test(msg)) {
        attachFallback();
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    cancelled = true;
    activeUnsub?.();
  };
}

export async function uploadDoubtScreenshot(
  uid: string,
  doubtId: string,
  file: File
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'screenshot.png';
  const storageRef = ref(storage, `users/${uid}/${doubtId}_${safeName}`);
  await uploadBytes(storageRef, file, {
    contentType: file.type || 'image/png',
  });
  return getDownloadURL(storageRef);
}

export async function saveNewDoubt(params: {
  uid: string;
  doubtId: string;
  language: string;
  skillLevel: SkillLevel;
  inputType: 'code' | 'image';
  originalCode: string;
  imageUrl: string;
  userDoubt: string;
  result: AnalysisResult;
}): Promise<void> {
  const {
    uid,
    doubtId,
    language,
    skillLevel,
    inputType,
    originalCode,
    imageUrl,
    userDoubt,
    result,
  } = params;

  const path = `users/${uid}/doubts/${doubtId}`;
  const cleanLang = (result.language || language || 'python').trim().slice(0, 48) || 'python';
  const cleanTitle = (result.title || `${cleanLang.toUpperCase()} Code Doubt`).trim().slice(0, 160) || 'Code Doubt';

  const payload = {
    id: doubtId,
    ownerId: uid,
    title: cleanTitle,
    language: cleanLang,
    skillLevel,
    inputType,
    originalCode: (originalCode || result.extractedCode || '').slice(0, 32000),
    imageUrl: (imageUrl || '').slice(0, 2048),
    userDoubt: (userDoubt || '').slice(0, 2000),
    result,
    messages: [] as ChatMessage[],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'doubts', doubtId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDoubtMessages(
  uid: string,
  doubtId: string,
  messages: ChatMessage[]
): Promise<void> {
  const path = `users/${uid}/doubts/${doubtId}`;
  const bounded = messages.slice(-60);
  try {
    await updateDoc(doc(db, 'users', uid, 'doubts', doubtId), {
      messages: bounded,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDoubtById(uid: string, doubtId: string): Promise<void> {
  const path = `users/${uid}/doubts/${doubtId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'doubts', doubtId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllDoubts(uid: string, doubtIds: string[]): Promise<void> {
  const path = `users/${uid}/doubts`;
  try {
    const batch = writeBatch(db);
    doubtIds.slice(0, 500).forEach((id) => {
      batch.delete(doc(db, 'users', uid, 'doubts', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
