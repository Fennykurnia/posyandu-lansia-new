// =========================================================
// FILE: js/login.js
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log("🔄 Login.js loaded");
    
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    // Cek Firebase tersedia
    if (typeof firebase === 'undefined') {
        console.error("❌ Firebase SDK tidak tersedia!");
        alert("Error: Firebase SDK tidak dimuat. Refresh halaman.");
        return;
    }

    if (typeof firebase.auth !== 'function') {
        console.error("❌ Firebase Auth tidak tersedia!");
        alert("Error: Firebase Auth tidak dimuat. Refresh halaman.");
        return;
    }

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
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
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