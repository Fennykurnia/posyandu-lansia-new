// =========================================================
// FILE: js/firebase-config.js (FINAL & LENGKAP)
// =========================================================

// Mengimpor fungsi-fungsi utama dari Firebase SDK (menggunakan CDN lama v7.10.0)
import { initializeApp } from "https://www.gstatic.com/firebase/7.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebase/7.10.0/firebase-firestore.js";
// --- KRITIS: AKTIFKAN IMPORT UNTUK AUTHENTICATION ---
import { getAuth } from "https://www.gstatic.com/firebase/7.10.0/firebase-auth.js";
import { FieldValue } from "https://www.gstatic.com/firebase/7.10.0/firebase-firestore.js";


// --- KONFIGURASI APLIKASI WEB FIREBASE ANDA (TETAP SAMA) ---
const firebaseConfig = {
  apiKey: "AIzaSyC629eqXaU27KADr_sNms4gURHueriO7RY", 
  authDomain: "posyandu-lansia-web.firebaseapp.com",
  projectId: "posyandu-lansia-web",
  storageBucket: "posyandu-lansia-web.appspot.com",
  messagingSenderId: "441256780904",
  appId: "1:441256780904:web:cd1f9ecd570ae57c0307dd"
};

// 1. Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// 2. Inisialisasi Layanan yang Dibutuhkan
const db = getFirestore(app); // Inisialisasi Firestore (Database)
// --- KRITIS: AKTIFKAN INISIALISASI AUTH ---
const auth = getAuth(app); // Inisialisasi Authentication

// 3. Eksport (Agar bisa digunakan di file JavaScript proyek lain)
// --- KRITIS: EKSPOR AUTH DAN FIELDVALUE ---
export { app, db, auth, FieldValue };