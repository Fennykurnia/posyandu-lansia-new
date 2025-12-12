// =========================================================
// FILE: js/login.js
// Tujuan: Menangani proses login akun menggunakan Firebase Authentication
// =========================================================

// --- PENTING: IMPORT MODUL FIREBASE DARI FILE KONFIGURASI ---
import { auth } from './firebase-config.js'; 
// Catatan: Pastikan firebase-config.js meng-export 'auth'

// Pengecekan sederhana apakah modul dimuat
if (!auth) {
    console.error("FIREBASE ERROR: Firebase Auth belum terinisialisasi. Cek import.");
}

document.addEventListener('DOMContentLoaded', function() {
    console.log("🔄 Login.js loaded");
    
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    // --- HAPUS SEMUA Pengecekan Global 'firebase' yang Lama (Baris 13-25) ---
    // Logika sudah ditangani oleh 'import' di atas.

    console.log("✅ Firebase Auth tersedia");

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    async function handleLogin(e) {
        e.preventDefault();
        console.log("🔄 Form submitted");
        
        // Sembunyikan error
        if (loginError) {
            loginError.classList.add('hidden');
        }

        // Ambil data
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        console.log("🔄 Attempting login with:", email);

        if (!email || !password) {
            showError('Email dan Password harus diisi!');
            return;
        }

        try {
            // --- GANTI DENGAN auth.signInWithEmailAndPassword ---
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            console.log("✅ Login berhasil! UID:", user.uid);
            
            // Redirect
            window.location.href = 'index.html';

        } catch (error) {
            console.error("❌ Login error:", error.code, error.message);

            let errorMessage = "Terjadi kesalahan saat login.";

            if (error.code === 'auth/user-not-found') {
                errorMessage = "Email tidak terdaftar.";
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = "Password salah.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Format email tidak valid.";
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = "Terlalu banyak percobaan. Coba lagi nanti.";
            } else {
                errorMessage = error.message;
            }

            showError(errorMessage);
        }
    }

    function showError(message) {
        if (!loginError) return;
        
        const errorSpan = loginError.querySelector('span');
        if (errorSpan) {
            errorSpan.textContent = message;
        }
        loginError.classList.remove('hidden');
    }
});