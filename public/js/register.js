// =========================================================
// FILE: public/js/register.js
// Tujuan: Menangani proses registrasi akun baru menggunakan Firebase Auth dan Firestore
// =========================================================

// --- PENTING: IMPORT MODUL FIREBASE DARI FILE KONFIGURASI ---
import { auth, db, FieldValue } from './firebase-config.js'; 
// Catatan: Pastikan firebase-config.js meng-export 'auth', 'db', dan 'FieldValue'

// Pengecekan sederhana apakah modul dimuat
if (!auth || !db) {
    console.error("FIREBASE ERROR: Firebase Auth/Firestore belum terinisialisasi. Cek import.");
}

document.addEventListener('DOMContentLoaded', function() {
    const registrationForm = document.getElementById('registrationForm');
    const registrationMessage = document.getElementById('registrationMessage'); 

    // --- UTILITY FUNCTION: Tampilkan Pesan ---
    function displayMessage(text, type) {
        // Hapus class lama
        registrationMessage.className = `error ${type}`; 
        
        // Atur pesan teks
        const messageSpan = registrationMessage.querySelector('span');
        if (messageSpan) {
            messageSpan.textContent = text;
        } else {
            registrationMessage.textContent = text;
        }
        
        // Atur ikon
        const messageIcon = registrationMessage.querySelector('i');
        if (messageIcon) {
            if (type === 'error') {
                messageIcon.className = 'fa-solid fa-circle-exclamation';
            } else if (type === 'success') {
                messageIcon.className = 'fa-solid fa-circle-check';
            } else {
                messageIcon.className = 'fa-solid fa-circle-info';
            }
        }

        registrationMessage.classList.remove('hidden');
    }

    if (registrationForm) {
        registrationForm.addEventListener('submit', handleRegistration);
    }
    
    async function handleRegistration(e) {
        e.preventDefault();
        displayMessage('Memproses pendaftaran...', 'info');

        // 1. Ambil data dari form
        const fullName = document.getElementById('fullName').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // --- 2. Validasi Klien ---
        if (password !== confirmPassword) {
            displayMessage('Kata Sandi dan Konfirmasi Kata Sandi tidak cocok.', 'error');
            return;
        }

        if (password.length < 6) { 
            displayMessage('Kata Sandi harus minimal 6 karakter.', 'error');
            return;
        }

        try {
            // 3. Buat Akun Pengguna di Firebase Authentication
            // Menggunakan 'auth' yang diimport
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // 4. Update Nama Tampilan di Firebase Auth
            // Metode ini masih berlaku di SDK modern
            await user.updateProfile({
                displayName: fullName
            });

            // 5. Simpan Data Profil Tambahan ke Firestore (Koleksi 'users')
            const defaultProfile = {
                namaPuskesmas: 'Puskesmas Semudun', 
                wilayahKerja: 'Kecamatan Sungai Kunyit',
                alamatPuskesmas: '',
                role: 'Administrator' // Set peran awal
            };
            
            // Menggunakan 'db' yang diimport
            await db.collection('users').doc(user.uid).set({
                uid: user.uid,
                nama: fullName,
                email: email,
                role: defaultProfile.role,
                namaPuskesmas: defaultProfile.namaPuskesmas,
                wilayahKerja: defaultProfile.wilayahKerja,
                // Menggunakan 'FieldValue' yang diimport
                createdAt: FieldValue.serverTimestamp(),
            });
            
            displayMessage(`✅ Pendaftaran Berhasil! Akun ${email} telah dibuat.`, 'success');
            
            // Redirect ke halaman login
            setTimeout(() => { 
                window.location.href = 'login.html'; 
            }, 2000); 

        } catch (error) {
            console.error("Error saat pendaftaran:", error);
            
            let errorMessage = "Terjadi kesalahan yang tidak diketahui.";
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = "Email ini sudah digunakan oleh akun lain. Silakan Login.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Format Email tidak valid.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Password terlalu lemah (minimal 6 karakter).";
            }
            
            displayMessage(`❌ Gagal Mendaftar: ${errorMessage}`, 'error');
        }
    }
});