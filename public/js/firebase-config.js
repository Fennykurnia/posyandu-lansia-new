// =========================================================
// FILE: firebase-config.js (COMPAT MODE) — FIXED 100%
// =========================================================

// Konfigurasi Firebase
const firebaseConfig = {
  apiKey: "AIzaSyC3DhqYqIKq_pR3W6Wcr8dU9wRQeLTTgJw",
  authDomain: "posyandu-lansia-web.firebaseapp.com",
  projectId: "posyandu-lansia-web",
  storageBucket: "posyandu-lansia-web.appspot.com",
  messagingSenderId: "441256780904",
  appId: "1:441256780904:web:cd1f9ecd570ae57c0307dd"
};

// Inisialisasi (COMPAT)
firebase.initializeApp(firebaseConfig);

// Objek global untuk file lain
window.auth = firebase.auth();
window.db = firebase.firestore();

console.log("🔥 Firebase COMPAT initialized");
console.log("Project:", firebaseConfig.projectId);
