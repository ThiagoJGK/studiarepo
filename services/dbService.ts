import { db } from '../firebase';
import { collection, doc, setDoc, getDocs, deleteDoc, query, where, Timestamp } from 'firebase/firestore';
import { GeneratedDocument } from '../App';

const COLLECTION_NAME = 'user_documents';

export const saveDocument = async (userId: string, document: GeneratedDocument) => {
    try {
        const docRef = doc(db, 'users', userId, COLLECTION_NAME, document.id);
        // Convert timestamp number to Firestore Timestamp if needed, or keep as number
        await setDoc(docRef, document);
        console.log("Document saved with ID: ", document.id);
    } catch (e) {
        console.error("Error adding document: ", e);
        throw e;
    }
};

export const getUserDocuments = async (userId: string): Promise<GeneratedDocument[]> => {
    try {
        const q = query(collection(db, 'users', userId, COLLECTION_NAME));
        const querySnapshot = await getDocs(q);
        const documents: GeneratedDocument[] = [];
        querySnapshot.forEach((doc) => {
            documents.push(doc.data() as GeneratedDocument);
        });
        return documents;
    } catch (e) {
        console.error("Error getting documents: ", e);
        throw e;
    }
};

export const deleteDocument = async (userId: string, documentId: string) => {
    try {
        await deleteDoc(doc(db, 'users', userId, COLLECTION_NAME, documentId));
    } catch (e) {
        console.error("Error deleting document: ", e);
        throw e;
    }
};
