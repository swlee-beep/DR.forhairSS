import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { Unsubscribe } from 'firebase/firestore';
import type { ConsultationFormData, ConsultationRecord } from '../shared/chartSchema.ts';
import {
  buildConsultationDocumentPayload,
  mapDocToConsultationRecord,
} from '../shared/firestoreMapper.ts';
import { db } from './firebase.ts';
import { OperationType, handleFirestoreError } from './firestoreError.ts';

export const CONSULTATIONS_COLLECTION = 'consultations';
export const DEFAULT_REALTIME_LIMIT = 500;

export async function createConsultationInFirestore(
  formData: ConsultationFormData
): Promise<{ id: string; createdAt: string; name: string }> {
  const nowIso = new Date().toISOString();
  const payload = buildConsultationDocumentPayload(formData, nowIso);
  try {
    const docRef = await addDoc(collection(db, CONSULTATIONS_COLLECTION), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      createdAt: nowIso,
      name: payload.name,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, CONSULTATIONS_COLLECTION);
  }
}

export function subscribeConsultations(
  onRecords: (records: ConsultationRecord[]) => void,
  onError: (error: unknown) => void,
  maxDocs: number = DEFAULT_REALTIME_LIMIT
): Unsubscribe {
  const q = query(
    collection(db, CONSULTATIONS_COLLECTION),
    orderBy('createdAtIso', 'desc'),
    limit(maxDocs)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs.map((docSnap) =>
        mapDocToConsultationRecord(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onRecords(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CONSULTATIONS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function getConsultationByIdFromFirestore(
  id: string
): Promise<ConsultationRecord | null> {
  const path = `${CONSULTATIONS_COLLECTION}/${id}`;
  try {
    const docSnap = await getDoc(doc(db, CONSULTATIONS_COLLECTION, id));
    if (!docSnap.exists()) return null;
    return mapDocToConsultationRecord(docSnap.id, docSnap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateConsultationInFirestore(
  id: string,
  formData: ConsultationFormData,
  existingCreatedAtIso?: string
): Promise<ConsultationRecord> {
  const path = `${CONSULTATIONS_COLLECTION}/${id}`;
  const nowIso = new Date().toISOString();
  const payload = buildConsultationDocumentPayload(formData, existingCreatedAtIso || nowIso);
  try {
    await updateDoc(doc(db, CONSULTATIONS_COLLECTION, id), {
      gender: payload.gender,
      name: payload.name,
      nameLower: payload.nameLower,
      phone: payload.phone,
      birthDate: payload.birthDate,
      consentAgreed: payload.consentAgreed,
      programName: payload.programName,
      visitPaths: payload.visitPaths,
      updatedAtIso: nowIso,
      updatedAt: serverTimestamp(),
      data: payload.data,
    });
    return {
      id,
      createdAt: payload.createdAtIso,
      updatedAt: nowIso,
      data: payload.data,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConsultationInFirestore(id: string): Promise<void> {
  const path = `${CONSULTATIONS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, CONSULTATIONS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
