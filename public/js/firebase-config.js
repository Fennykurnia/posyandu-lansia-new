// ================================================================
// FILE: js/firebase-config.js
// Tujuan: Inisialisasi Aplikasi dan Database Firebase
// ================================================================

// Config dari Firebase Console (Project: posyandu-lansia-503ab)
const firebaseConfig = {
  apiKey: "AIzaSyAGhVDszyWKZxFPs-x5ZLH5dO_EBUC-IWk",
  authDomain: "posyandu-lansia-2025.firebaseapp.com",
  projectId: "posyandu-lansia-2025",
  storageBucket: "posyandu-lansia-2025.firebasestorage.app",
  messagingSenderId: "94986808784",
  appId: "1:94986808784:web:be2b18cdd5efbe7b733505"
};

// Inisialisasi Firebase
console.log("🔄 Memulai inisialisasi Firebase...");

try {
    // Check if Firebase SDK loaded
    if (typeof firebase === 'undefined') {
        throw new Error("Firebase SDK tidak dimuat!");
    }
    
    // Initialize Firebase
    const app = firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth();
    
    console.log("✅ Firebase berhasil diinisialisasi");
    console.log("✅ Project ID:", firebaseConfig.projectId);
    console.log("✅ Auth Domain:", firebaseConfig.authDomain);
    console.log("✅ Auth tersedia:", typeof firebase.auth);
    console.log("✅ Firestore tersedia:", typeof db);
    
} catch (error) {
    console.error("❌ FATAL ERROR - Firebase gagal diinisialisasi!");
    console.error("Error:", error.message);
    console.error("Pastikan Firebase SDK dimuat dengan benar di HTML!");
} 