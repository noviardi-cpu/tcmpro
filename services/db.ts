
import { UserAccount, SavedPatient } from '../types';
import { dbFirebase } from './firebase';
import { collection, getDocs, doc, setDoc, deleteDoc, orderBy, query } from 'firebase/firestore';

export const DEFAULT_ADMIN: UserAccount = {
  username: 'admin',
  password: '', 
  role: 'admin',
  createdAt: Date.now()
};

export const db = {
  users: {
    getAll: async (): Promise<UserAccount[]> => {
      try {
        const querySnapshot = await getDocs(collection(dbFirebase, 'users'));
        const users: UserAccount[] = [];
        querySnapshot.forEach((doc) => {
          users.push(doc.data() as UserAccount);
        });
        if (users.length === 0) return [DEFAULT_ADMIN];
        return users;
      } catch (e) {
        console.error("Firebase users fetch error:", e);
        return [DEFAULT_ADMIN];
      }
    },
    add: async (user: UserAccount): Promise<boolean> => {
      try {
        await setDoc(doc(dbFirebase, 'users', user.username), user);
        return true;
      } catch (e) {
        console.error("Firebase users add error:", e);
        return false;
      }
    },
    delete: async (username: string): Promise<boolean> => {
      try {
        await deleteDoc(doc(dbFirebase, 'users', username));
        return true;
      } catch (e) {
        return false;
      }
    }
  },
  patients: {
    getAll: async (): Promise<SavedPatient[]> => {
      try {
        const q = query(collection(dbFirebase, 'patients'), orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        const patients: SavedPatient[] = [];
        querySnapshot.forEach((doc) => {
          patients.push(doc.data() as SavedPatient);
        });
        return patients;
      } catch (e) {
        console.error("Firebase patients fetch error:", e);
        return [];
      }
    },
    add: async (patient: SavedPatient) => {
      try {
        await setDoc(doc(dbFirebase, 'patients', patient.id), patient);
      } catch (e) {
        console.error('Failed to save patient to Firebase', e);
      }
    },
    delete: async (id: string) => {
      try {
        await deleteDoc(doc(dbFirebase, 'patients', id));
      } catch (e) {
        console.error('Failed to delete patient from Firebase', e);
      }
    }
  }
};
