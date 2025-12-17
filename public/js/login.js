// =========================================================
// FILE: js/login.js (KEMBALI KE ALUR DASAR: TANPA EMAIL VERIFICATION CHECK)
// Tujuan: Menangani proses masuk (login).
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: Auth tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Login page loading...');

    const auth = window.auth;

    // Referensi elemen DOM
    const loginForm = document.getElementById('loginForm');
    const loginMessage = document.getElementById('loginMessage');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    // --- FUNGSI: Show Firebase Error ---
    function showFirebaseError() {
        if (loginMessage) {
            const spanElement = loginMessage.querySelector("span");
            if (spanElement) {
                spanElement.textContent = "Firebase belum siap. Silakan refresh halaman.";
            }
            loginMessage.classList.remove('hidden');
        }
    }

    // --- FUNGSI: Show Message (Error atau Success) ---
    function showMessage(message, type = 'error') {
        if (!loginMessage) return;

        const spanElement = loginMessage.querySelector('span');
        const iconElement = loginMessage.querySelector('i');

        loginMessage.classList.remove('hidden', 'error', 'success');
        
        if (type === 'success') {
            loginMessage.classList.add('success');
            loginMessage.style.background = '#d4edda';
            loginMessage.style.color = '#155724';
            loginMessage.style.border = '1px solid #c3e6cb';
            if (iconElement) {
                iconElement.className = 'fa-solid fa-circle-check';
            }
        } else {
            loginMessage.classList.add('error');
            loginMessage.style.background = '#ffebee';
            loginMessage.style.color = '#c62828';
            loginMessage.style.border = '1px solid #ef9a9a';
            if (iconElement) {
                iconElement.className = 'fa-solid fa-circle-exclamation';
            }
        }

        if (spanElement) {
            spanElement.textContent = message;
        }

        if (type === 'error') {
            setTimeout(() => {
                hideMessage();
            }, 5000);
        }
    }

    // --- FUNGSI: Hide Message ---
    function hideMessage() {
        if (loginMessage) {
            loginMessage.classList.add('hidden');
        }
    }

    // --- CEK: Jika user sudah login → redirect ke dashboard ---
    auth.onAuthStateChanged(function(user) {
        if (user) {
            console.log('✅ User sudah login, redirect ke dashboard...');
            window.location.href = 'index.html'; 
        }
    });

    // --- HANDLE: Submit Login Form ---
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            hideMessage();

            if (!email) {
                showMessage('Email tidak boleh kosong!'); return;
            }

            if (!password) {
                showMessage('Password tidak boleh kosong!'); return;
            }

            // Disable button dan tampilkan loading
            const submitButton = loginForm.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = true;
                const originalHTML = submitButton.innerHTML;
                submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Masuk...';

                try {
                    console.log('🔑 Mencoba login user dengan email:', email);

                    // 1. Proses Login menggunakan Firebase Authentication
                    const userCredential = await auth.signInWithEmailAndPassword(email, password);
                    const user = userCredential.user; 
                    
                    // Pengecekan email verification dihilangkan

                    console.log('✅ Login berhasil!');

                    // Tampilkan pesan sukses dan redirect
                    showMessage('✅ Berhasil masuk! Mengarahkan ke dashboard...', 'success');

                    setTimeout(() => {
                        window.location.href = 'index.html';
                    }, 1000);

                } catch (error) {
                    console.error('❌ Login gagal:', error);

                    let errorMessage = 'Login gagal. Periksa kembali email dan password Anda.';

                    switch (error.code) {
                        case 'auth/invalid-email':
                        case 'auth/user-disabled':
                        case 'auth/user-not-found':
                            errorMessage = 'Email tidak terdaftar atau telah dinonaktifkan.';
                            break;
                        case 'auth/wrong-password':
                            errorMessage = 'Password salah. Periksa kembali password Anda.';
                            break;
                        case 'auth/network-request-failed':
                            errorMessage = 'Gagal terhubung ke server. Periksa koneksi internet Anda.';
                            break;
                        default:
                            errorMessage = `Login gagal: ${error.message}`;
                    }

                    // Tampilkan pesan error
                    showMessage(errorMessage);

                } finally {
                    // Kembalikan button ke state normal
                    if (submitButton) {
                        submitButton.disabled = false;
                        submitButton.innerHTML = originalHTML;
                    }
                }
            }
        });
    }

    // --- HANDLE: Clear message saat user mulai mengetik ---
    const allInputs = [emailInput, passwordInput];
    allInputs.forEach(input => {
        if (input) {
            input.addEventListener('input', hideMessage);
        }
    });

    console.log('✅ Login.js loaded successfully');
});