import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD5JV-J6uxBGzOT_5qW4sNvb3IrQgzPb44",
  authDomain: "siswa-informatika.firebaseapp.com",
  projectId: "siswa-informatika",
  storageBucket: "siswa-informatika.firebasestorage.app",
  messagingSenderId: "295071435047",
  appId: "1:295071435047:web:cd7a17d424d80ff5550102",
  measurementId: "G-V78PZM3Q3C",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;