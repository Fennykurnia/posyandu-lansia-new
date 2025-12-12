// =========================================================
// FILE: js/sidebar.js
// Tujuan: Generate sidebar, inisialisasi profile, dan proteksi halaman.
// =========================================================

// --- PENTING: IMPORT MODUL FIREBASE DARI FILE KONFIGURASI ---
import { auth, db } from './firebase-config.js'; 
// Catatan: 'db' harus di-export dari firebase-config.js untuk Firestore

// Pengecekan sederhana apakah modul dimuat
if (!auth || !db) {
    console.error("FIREBASE ERROR: Firebase Auth/Firestore belum terinisialisasi. Cek import.");
}


document.addEventListener('DOMContentLoaded', function() {
    
    // --- HAPUS Pengecekan Global 'firebase' yang Lama ---
    // if (typeof firebase === 'undefined') { ... }

    // 1. PROTEKSI HALAMAN & MUAT SIDEBAR
    // Menggunakan auth.onAuthStateChanged dari import
    auth.onAuthStateChanged(async function(user) {
        const currentPage = getCurrentPage();
        const publicPages = ['login.html', 'lupa_password.html', 'register.html'];

        if (!user) {
            // JANGAN MUAT SIDEBAR DI HALAMAN PUBLIC
            if (!publicPages.includes(currentPage)) {
                // Redirect ke login jika mencoba mengakses halaman privat tanpa login
                window.location.href = 'login.html';
            }
        } else {
            // Jika user login, muat sidebar dan data profil dari Firestore
            // Ambil data profil dari Firestore. 
            const profileData = await fetchProfileDataFromFirestore(user.uid, user.email);
            
            // PENTING: Panggil generateSidebar di sini (setelah fetch data)
            generateSidebar(profileData); 
        }
    });

    // --- FUNGSI BARU: Mengambil data profil dari Firestore ---
    async function fetchProfileDataFromFirestore(uid, email) {
        // Fallback profile dari data Auth jika Firestore gagal
        let profile = { 
            // Menggunakan user.displayName, yang sudah ada di scope onAuthStateChanged
            nama: auth.currentUser?.displayName || email, 
            email: email,
            role: 'Petugas', 
            photo: getDefaultAvatarSidebar() 
        };

        // db sudah diimport, tidak perlu pengecekan global
        
        try {
            // Menggunakan db yang diimport
            const doc = await db.collection('users').doc(uid).get();
            if (doc.exists) {
                // Gabungkan data Auth dengan data Firestore
                return { 
                    ...profile, // Ambil nama/email dari Auth
                    ...doc.data(), 
                    uid: doc.id
                };
            }
        } catch (e) {
            console.error("Gagal mengambil data profil dari Firestore:", e);
        }
        // Jika Firestore gagal, kembalikan data Auth (profile)
        return profile; 
    }


    // --- FUNGSI GENERATE SIDEBAR (TETAP SAMA) ---
    function generateSidebar(profile) {
        const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
        if (!sidebar) return;
        
        const currentPage = getCurrentPage();
        const photoUrl = profile.photo || getDefaultAvatarSidebar();
        
        sidebar.innerHTML = `
            <div class="profile-section" onclick="window.location.href='profile.html'">
                <img src="${photoUrl}" alt="Profile" class="profile-avatar">
                <p class="profile-name">${profile.nama || profile.email}</p>
                <p class="profile-role">${profile.role || 'Petugas'}</p>
            </div>
            
            <h2>Posyandu Lansia</h2>
            <ul>
                <li ${currentPage === 'index.html' ? 'class="active"' : ''}><a href="index.html">Dashboard</a></li>
                <li ${currentPage === 'data_lansia.html' ? 'class="active"' : ''}><a href="data_lansia.html">Data Lansia</a></li>
                <li ${currentPage === 'from_pemeriksaan.html' ? 'class="active"' : ''}><a href="from_pemeriksaan.html">Form Pemeriksaan</a></li>
                <li ${currentPage === 'statistik.html' ? 'class="active"' : ''}><a href="statistik.html">Statistik</a></li>
                <li ${currentPage === 'peta.html' ? 'class="active"' : ''}><a href="peta.html">Peta Wilayah</a></li>
                <li ${currentPage === 'laporan.html' ? 'class="active"' : ''}><a href="laporan.html">Laporan</a></li>
                <li ${currentPage === 'profile.html' ? 'class="active"' : ''}><a href="profile.html">Profile</a></li>
                <li style="margin-top: 50px;"><a href="#" id="logoutButton">Logout</a></li>
            </ul>
        `;

        document.getElementById('logoutButton').addEventListener('click', handleLogout);
    }
    
    // --- FUNGSI LOGOUT FIREBASE (TETAP SAMA) ---
    function handleLogout(e) {
        e.preventDefault();
        if (confirm("Anda yakin ingin logout?")) {
            // Menggunakan auth.signOut dari import
            auth.signOut().then(() => {
                window.location.href = 'login.html';
            }).catch((error) => {
                console.error("Error saat logout:", error);
                alert("Gagal logout. Silakan coba lagi.");
            });
        }
    }


    // --- UTILITY BAWAAN (TETAP SAMA) ---
    function getDefaultAvatarSidebar() {
        return 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="50" fill="#009879"/>
                <circle cx="50" cy="35" r="18" fill="white"/>
                <ellipse cx="50" cy="75" rx="25" ry="20" fill="white"/>
            </svg>
        `);
    }

    function getCurrentPage() {
        const path = window.location.pathname;
        const page = path.split('/').pop();
        return page || 'index.html';
    }

    // Menggunakan auth.currentUser dari import
    window.updateSidebarProfile = function() {
        // Muat ulang data profil dan sidebar
        auth.currentUser?.reload().then(() => {
            fetchProfileDataFromFirestore(auth.currentUser.uid, auth.currentUser.email)
                .then(generateSidebar);
        });
    }
});