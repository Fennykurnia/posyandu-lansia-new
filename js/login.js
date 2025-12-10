// =========================================================
// FILE: js/login.js
// Tujuan: Menangani proses login dan verifikasi kredensial menggunakan Firebase Auth
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    if (typeof firebase === 'undefined') {
        console.error("FIREBASE ERROR: Firebase SDK belum dimuat.");
        return;
    }
    
    // Opsional: Redirect ke dashboard jika pengguna sudah login
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            const currentPage = window.location.pathname.split('/').pop();
            if (currentPage === 'login.html') {
                window.location.href = 'index.html'; 
            }
        }
    });

    function displayError(message) {
        loginError.textContent = message;
        loginError.classList.remove('hidden');
    }

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    async function handleLogin(e) {
        e.preventDefault();
        
        // Asumsi input username adalah email
        const emailInput = document.getElementById('username').value.trim();
        const passwordInput = document.getElementById('password').value.trim();
        
        loginError.classList.add('hidden');
        
        try {
            // Verifikasi Email dan Password menggunakan Firebase Auth
            await firebase.auth().signInWithEmailAndPassword(emailInput, passwordInput);
            
            // Jika berhasil, sesi disimpan otomatis, redirect ke dashboard
            window.location.href = 'index.html';

        } catch (error) {
            console.error("Error saat login:", error);
            
            let errorMessage = "Gagal login. Silakan cek Username/Password Anda.";
            if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                errorMessage = "Username (Email) atau Password salah.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Format Email tidak valid.";
            }
            
            displayError(errorMessage);
        }
    }
});