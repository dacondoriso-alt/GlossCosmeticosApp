import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";


const firebaseConfig = {
  apiKey: "AIzaSyAH6frzaE7NTqmP5bCPkilI8HN4pB-OTKk",
  authDomain: "gloss-admin.firebaseapp.com",
  projectId: "gloss-admin",
  storageBucket: "gloss-admin.firebasestorage.app",
  messagingSenderId: "975504497639",
  appId: "1:975504497639:web:17307d625c95f42e47bb42"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);