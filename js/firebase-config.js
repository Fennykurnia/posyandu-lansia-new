// =========================================================
// FILE: js/firebase-config.js
// Tujuan: Inisialisasi Aplikasi dan Database Firebase
// =========================================================

// PASTIKAN SEMUA NILAI DI BAWAH INI DIGANTI DENGAN KUNCI ANDA
const firebaseConfig = {
    apiKey: "AIzaSyAzRyA6lYg56-qyCevUot-oXyhTK LjYhX73u...", 
    authDomain: "posyandu-lansia-ec71f.firebaseapp.com",
    projectId: "posyandu-lansia-ec71f",
    storageBucket: "posyandu-lansia-ec71f.appspot.com",
    messagingSenderId: "271860013142",
    appId: "1:271860013142:web:e401a0a4e66f4cb52583f7",
    measurementId: "G-EPRDXMLY91"
};

// Inisialisasi Firebase App
const app = firebase.initializeApp(firebaseConfig);

// Inisialisasi Firestore Database (Objek 'db' ini akan kita gunakan)
const db = firebase.firestore(); 

console.log("Firebase dan Firestore berhasil diinisialisasi.");