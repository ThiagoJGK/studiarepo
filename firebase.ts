import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your actual Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyD2vd0o0E6uoBMqkPDRef2uptKc-27SK1g",
    authDomain: "studia-app-8eaf3.firebaseapp.com",
    projectId: "studia-app-8eaf3",
    storageBucket: "studia-app-8eaf3.firebasestorage.app",
    messagingSenderId: "420521865854",
    appId: "1:420521865854:web:5bb0ed9a0fbdf57a219e2f"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
