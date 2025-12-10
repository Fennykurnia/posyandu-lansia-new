// =========================================================
// FILE: js/profile.js
// Tujuan: Mengelola profile pengguna, upload foto, ubah password, dan pengaturan menggunakan FIRESTORE & AUTH
// =========================================================

let currentPhotoData = null;
let currentUser = null; // Menyimpan objek user yang sedang login

document.addEventListener('DOMContentLoaded', function() {
    // 1. Cek status login
    firebase.auth().onAuthStateChanged(function(user) {
        if (user) {
            currentUser = user;
            loadProfileData(user);
            setupPhotoUpload();
            setupFormSubmit();
        } else {
            // Seharusnya sudah dicegah oleh js/sidebar.js, tapi ini fallback
            window.location.href = 'login.html'; 
        }
    });
});

// ===== LOAD PROFILE DATA (DARI FIRESTORE & AUTH) =====
async function loadProfileData(user) {
    if (typeof db === 'undefined') {
        alert("Gagal terhubung ke database. Cek koneksi Firebase.");
        return;
    }
    
    try {
        // Ambil data dari koleksi 'users' berdasarkan UID (ID Pengguna Firebase)
        const doc = await db.collection('users').doc(user.uid).get();
        let profile = {};

        if (doc.exists) {
            profile = doc.data();
        } else {
            // Jika dokumen di Firestore belum ada (misal, akun lama), gunakan default dari Auth
            profile = {
                nama: user.displayName || 'Administrator',
                email: user.email,
                role: 'Administrator',
                photo: user.photoURL || getDefaultAvatar(),
                // Default Puskesmas dari inisialisasi awal (jika tidak ada di Firestore)
                namaPuskesmas: 'Puskesmas Semudun', 
                wilayahKerja: 'Kecamatan Sungai Kunyit',
                alamatPuskesmas: '',
                notifPemeriksaan: true,
                notifLansiaBaru: true,
                notifReminder: true
            };
        }
        
        // Update form fields
        document.getElementById('nama').value = profile.nama || user.displayName || '';
        document.getElementById('username').value = profile.email || user.email || ''; // Menggunakan email sebagai username
        document.getElementById('email').value = profile.email || user.email || ''; 
        document.getElementById('noHp').value = profile.noHp || '';
        document.getElementById('namaPuskesmas').value = profile.namaPuskesmas || '';
        document.getElementById('wilayahKerja').value = profile.wilayahKerja || '';
        document.getElementById('alamatPuskesmas').value = profile.alamatPuskesmas || '';
        
        // Load notifikasi settings
        document.getElementById('notifPemeriksaan').checked = profile.notifPemeriksaan !== false;
        document.getElementById('notifLansiaBaru').checked = profile.notifLansiaBaru !== false;
        document.getElementById('notifReminder').checked = profile.notifReminder !== false;
        
        // Update header dan foto
        const photoUrl = profile.photo || user.photoURL || getDefaultAvatar();
        document.getElementById('headerName').textContent = profile.nama || user.displayName || 'Pengguna';
        document.getElementById('headerRole').textContent = profile.role || 'Administrator';
        document.getElementById('headerAvatar').src = photoUrl;
        document.getElementById('currentPhoto').src = photoUrl;
        
        currentPhotoData = profile.photo;

    } catch (error) {
        console.error("Error memuat profile:", error);
    }
}

// ===== SETUP PHOTO UPLOAD & HANDLING (TETAP SAMA) =====
function setupPhotoUpload() {
    const photoInput = document.getElementById('photoInput');
    
    photoInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        
        if (!file) return;
        
        // [Kode validasi file tetap sama...]
        if (!file.type.match('image.*')) {
            alert('❌ File harus berupa gambar (JPG, PNG, dll)');
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            alert('❌ Ukuran file maksimal 2MB');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(event) {
            const dataUrl = event.target.result;
            
            // Update preview
            document.getElementById('currentPhoto').src = dataUrl;
            document.getElementById('headerAvatar').src = dataUrl;
            
            // Simpan data untuk nanti
            currentPhotoData = dataUrl;
        };
        reader.readAsDataURL(file);
    });
}

// ===== SETUP FORM SUBMIT (MIGRASI KE FIRESTORE & AUTH) =====
function setupFormSubmit() {
    const form = document.getElementById('formProfile');
    
    form.addEventListener('submit', handleProfileSubmit);
}

async function handleProfileSubmit(e) {
    e.preventDefault();
    
    const user = currentUser; // User yang sedang login
    
    // 1. Ambil data dari form
    const profileUpdates = {
        nama: document.getElementById('nama').value.trim(),
        email: document.getElementById('email').value.trim(), // Email baru
        noHp: document.getElementById('noHp').value.trim(),
        photo: currentPhotoData || user.photoURL || '',
        namaPuskesmas: document.getElementById('namaPuskesmas').value.trim(),
        wilayahKerja: document.getElementById('wilayahKerja').value.trim(),
        alamatPuskesmas: document.getElementById('alamatPuskesmas').value.trim(),
        notifPemeriksaan: document.getElementById('notifPemeriksaan').checked,
        notifLansiaBaru: document.getElementById('notifLansiaBaru').checked,
        notifReminder: document.getElementById('notifReminder').checked
    };
    
    // Validasi field wajib
    if (!profileUpdates.nama || !profileUpdates.email) {
        alert('❌ Nama dan Email harus diisi!');
        return;
    }
    
    try {
        // --- 2. UPDATE FIREBASE AUTH (Nama Tampilan & Email) ---
        
        // Update Nama Tampilan di Firebase Auth
        if (profileUpdates.nama !== user.displayName) {
             await user.updateProfile({ displayName: profileUpdates.nama });
        }
        
        // Update Email di Firebase Auth
        if (profileUpdates.email !== user.email) {
            await user.updateEmail(profileUpdates.email);
            alert('⚠️ Email berhasil diubah. Anda mungkin perlu login ulang dengan email baru Anda.');
        }

        // --- 3. UPDATE PASSWORD (Menggunakan Firebase Auth) ---
        
        const passwordLama = document.getElementById('passwordLama').value;
        const passwordBaru = document.getElementById('passwordBaru').value;
        const passwordKonfirmasi = document.getElementById('passwordKonfirmasi').value;

        if (passwordBaru) {
            if (passwordBaru !== passwordKonfirmasi) {
                alert('❌ Password baru dan konfirmasi tidak cocok!');
                return;
            }
            if (passwordBaru.length < 6) {
                alert('❌ Password baru minimal 6 karakter!');
                return;
            }
            
            // Re-authenticate user (Wajib sebelum ganti password)
            const credential = firebase.auth.EmailAuthProvider.credential(user.email, passwordLama);
            await user.reauthenticateWithCredential(credential);

            // Ganti password
            await user.updatePassword(passwordBaru);
            alert('✅ Password berhasil diubah!');
        }

        // --- 4. UPDATE FIRESTORE (Data Puskesmas & Notifikasi) ---
        
        // Ambil peran yang sudah ada (kita tidak membiarkan user mengubah peran)
        const existingDoc = await db.collection('users').doc(user.uid).get();
        const existingRole = existingDoc.exists ? existingDoc.data().role : 'Administrator'; 
        
        const dataToStore = {
            ...profileUpdates,
            role: existingRole, // Pertahankan peran lama
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        // Simpan data di koleksi 'users'
        await db.collection('users').doc(user.uid).set(dataToStore, { merge: true });

        alert('✅ Profile berhasil disimpan di Firebase!');

        // 5. Update sidebar
        if (typeof updateSidebarProfile === 'function') {
            updateSidebarProfile();
        }
        
        // Reset password fields
        document.getElementById('passwordLama').value = '';
        document.getElementById('passwordBaru').value = '';
        document.getElementById('passwordKonfirmasi').value = '';
        
        // Muat ulang data profile (untuk menampilkan nama baru jika ada)
        loadProfileData(user); 

    } catch (error) {
        console.error("Error saat menyimpan profile:", error);
        let errorMessage = error.message;

        if (error.code === 'auth/requires-recent-login') {
            errorMessage = 'Anda harus login kembali baru-baru ini untuk mengubah password atau email. Silakan logout dan login lagi.';
        } else if (error.code === 'auth/wrong-password') {
            errorMessage = 'Password lama yang Anda masukkan salah.';
        }
        alert(`❌ Gagal menyimpan profile: ${errorMessage}`);
    }
}

// ===== GET DEFAULT AVATAR (TETAP SAMA) =====
function getDefaultAvatar() {
    return 'data:image/svg+xml,' + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="50" fill="#009879"/>
            <circle cx="50" cy="35" r="18" fill="white"/>
            <ellipse cx="50" cy="75" rx="25" ry="20" fill="white"/>
        </svg>
    `);
}