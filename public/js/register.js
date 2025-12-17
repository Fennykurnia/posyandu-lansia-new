// =========================================================
// FILE: js/register.js (KEMBALI KE ALUR DASAR: TANPA EMAIL VERIFICATION)
// Tujuan: Menangani proses pendaftaran akun & memastikan redirect ke login.
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.auth === 'undefined' || typeof window.db === 'undefined') {
        console.error("FIREBASE ERROR: Auth atau Firestore tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Register page loading...');

    const auth = window.auth;
    const db = window.db;

    // Referensi elemen DOM
    const registerForm = document.getElementById('registerForm');
    const registerMessage = document.getElementById('registerMessage');
    const namaLengkapInput = document.getElementById('namaLengkap');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    // --- FUNGSI: Show Firebase Error ---
    function showFirebaseError() {
        if (registerMessage) {
            const spanElement = registerMessage.querySelector("span");
            if (spanElement) {
                spanElement.textContent = "Firebase belum siap. Silakan refresh halaman.";
            }
            registerMessage.classList.remove('hidden');
        }
    }

    // --- FUNGSI: Show Message (Error atau Success) ---
    function showMessage(message, type = 'error') {
        if (!registerMessage) return;

        const spanElement = registerMessage.querySelector('span');
        const iconElement = registerMessage.querySelector('i');

        registerMessage.classList.remove('hidden', 'error', 'success');
        
        if (type === 'success') {
            registerMessage.classList.add('success');
            registerMessage.style.background = '#d4edda';
            registerMessage.style.color = '#155724';
            registerMessage.style.border = '1px solid #c3e6cb';
            if (iconElement) {
                iconElement.className = 'fa-solid fa-circle-check';
            }
        } else {
            registerMessage.classList.add('error');
            registerMessage.style.background = '#ffebee';
            registerMessage.style.color = '#c62828';
            registerMessage.style.border = '1px solid #ef9a9a';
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
        if (registerMessage) {
            registerMessage.classList.add('hidden');
        }
    }

    // --- HANDLE: Submit Register Form ---
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Ambil nilai input
            const namaLengkap = namaLengkapInput.value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;

            // Sembunyikan pesan sebelumnya
            hideMessage();

            // Validasi input (disederhanakan)
            if (!namaLengkap || namaLengkap.length < 3) {
                 showMessage('Nama lengkap minimal 3 karakter!'); return;
            }
            if (!email) {
                 showMessage('Email tidak boleh kosong!'); return;
            }
            if (password.length < 6) {
                 showMessage('Password minimal 6 karakter!'); return;
            }
            if (password !== confirmPassword) {
                 showMessage('Password dan konfirmasi password tidak cocok!'); return;
            }

            // Disable button dan tampilkan loading
            const submitButton = registerForm.querySelector('button[type="submit"]');
            if (submitButton) {
                submitButton.disabled = true;
                const originalHTML = submitButton.innerHTML;
                submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mendaftar...';

                try {
                    console.log('📝 Mendaftarkan user baru dengan email:', email);

                    // 1. Daftar user di Firebase Authentication
                    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                    const user = userCredential.user;

                    // 2. Update display name
                    await user.updateProfile({
                        displayName: namaLengkap
                    });
                    
                    // 3. Simpan data lengkap user di Firestore
                    await db.collection('puskesmas_users').doc(user.uid).set({
                        uid: user.uid,
                        namaLengkap: namaLengkap,
                        email: email,
                        role: 'Petugas Puskesmas',
                        photo: getDefaultAvatar(),
                        // emailVerified: user.emailVerified, <-- DIHAPUS
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });

                    console.log('✅ Data user berhasil disimpan ke Firestore');
                    
                    // 4. Paksa user logout
                    await auth.signOut();
                    console.log('🔑 User berhasil di-logout setelah pendaftaran.');

                    // 5. Tampilkan pesan sukses dan redirect ke login
                    showMessage('✅ Akun berhasil dibuat! Silakan Masuk menggunakan akun Anda.', 'success'); 

                    setTimeout(() => {
                        window.location.replace('login.html'); 
                    }, 2000); // Kembali ke 2 detik


                } catch (error) {
                    console.error('❌ Pendaftaran gagal:', error);

                    let errorMessage = 'Gagal membuat akun. Silakan coba lagi.';
                    switch (error.code) {
                        case 'auth/email-already-in-use':
                            errorMessage = 'Email sudah digunakan. Silakan gunakan email lain atau login.';
                            break;
                        case 'auth/invalid-email':
                            errorMessage = 'Format email tidak valid. Periksa kembali email Anda.';
                            break;
                        case 'auth/weak-password':
                            errorMessage = 'Password terlalu lemah. Gunakan minimal 6 karakter.';
                            break;
                        case 'auth/network-request-failed':
                            errorMessage = 'Gagal terhubung ke server. Periksa koneksi internet Anda.';
                            break;
                        default:
                            errorMessage = `Pendaftaran gagal: ${error.message}`;
                    }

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
    const allInputs = [namaLengkapInput, emailInput, passwordInput, confirmPasswordInput];
    allInputs.forEach(input => {
        if (input) {
            input.addEventListener('input', hideMessage);
        }
    });

    // --- UTILITY FUNCTION: Get Default Avatar ---
    function getDefaultAvatar() {
        return 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="50" fill="#009879"/>
                <circle cx="50" cy="35" r="18" fill="white"/>
                <ellipse cx="50" cy="75" rx="25" ry="20" fill="white"/>
            </svg>
        `);
    }

    console.log('✅ Register.js loaded successfully');
});