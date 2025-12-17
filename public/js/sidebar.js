// =========================================================
// FILE: js/sidebar.js - OPTIMIZED VERSION
// Tujuan: Generate sidebar dengan loading skeleton untuk UX lebih baik
// =========================================================

console.log("🔄 Loading sidebar.js...");

// Fungsi untuk inisialisasi sidebar
function initSidebar() {
    // Tunggu sampai Firebase ready
    if (typeof firebase === 'undefined' || !window.auth || !window.db) {
        console.warn("⏳ Firebase belum ready, tunggu 100ms...");
        setTimeout(initSidebar, 100);
        return;
    }

    console.log("✅ Firebase ready, memulai sidebar...");

    const auth = window.auth;
    const db = window.db;

    // Tampilkan loading skeleton dulu
    showLoadingSkeleton();

    // 1. PROTEKSI HALAMAN & MUAT SIDEBAR
    auth.onAuthStateChanged(async function(user) {
        const currentPage = getCurrentPage();
        const publicPages = ['login.html', 'lupa_password.html', 'register.html'];

        if (!user) {
            if (!publicPages.includes(currentPage)) {
                console.warn("❌ User belum login, redirect ke login.html");
                window.location.href = 'login.html';
            }
            return;
        }

        console.log("✅ User logged in:", user.email);

        if (publicPages.includes(currentPage)) {
            console.log("🔄 User sudah login, redirect ke dashboard");
            window.location.href = 'index.html';
            return;
        }

        // Ambil data profil dari Firestore
        const profileData = await fetchProfileDataFromFirestore(user.uid, user.email);
        
        // Generate sidebar dengan data profil
        generateSidebar(profileData);
        
        // Update display name di header (jika ada)
        updateHeaderDisplay(profileData);
    });

    // --- FUNGSI: Tampilkan Loading Skeleton ---
    function showLoadingSkeleton() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        sidebar.innerHTML = `
            <div class="sidebar-loading">
                <div style="text-align: center; margin-bottom: 30px;">
                    <div class="skeleton skeleton-avatar"></div>
                    <div class="skeleton skeleton-text short"></div>
                    <div class="skeleton skeleton-text short"></div>
                </div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
                <div class="skeleton skeleton-menu"></div>
            </div>
        `;
    }

    // --- FUNGSI: Mengambil data profil dari Firestore ---
    async function fetchProfileDataFromFirestore(uid, email) {
        let profile = { 
            namaLengkap: auth.currentUser?.displayName || email.split('@')[0], 
            email: email,
            role: 'Petugas Puskesmas', 
            photo: getDefaultAvatar()
        };
        
        try {
            const doc = await db.collection('puskesmas_users').doc(uid).get(); 
            if (doc.exists) {
                const firestoreData = doc.data();
                console.log("✅ Data Firestore berhasil dimuat:", firestoreData);
                return { 
                    ...profile, 
                    ...firestoreData,
                    uid: uid
                };
            } else {
                console.warn("⚠️ Dokumen user tidak ditemukan di Firestore");
            }
        } catch (e) {
            console.error("❌ Gagal mengambil data profil dari Firestore:", e);
        }
        
        return profile; 
    }

    // --- FUNGSI: Generate HTML Sidebar ---
    function generateSidebar(profile) {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) {
            console.error("❌ Element #sidebar tidak ditemukan!");
            return;
        }
        
        const currentPage = getCurrentPage();
        const photoUrl = profile.photo || getDefaultAvatar();
        const userName = profile.namaLengkap || profile.email.split('@')[0];
        const userRole = profile.role || 'Petugas Puskesmas';
        
        sidebar.innerHTML = `
            <div class="logo-section">
                <i class="fas fa-heart-pulse"></i>
                <h2>Posyandu Lansia</h2>
            </div>

            <div class="profile-section" onclick="window.location.href='profile.html'" style="cursor: pointer;">
                <img src="${photoUrl}" alt="Profile" class="profile-avatar" onerror="this.src='${getDefaultAvatar()}'">
                <p class="profile-name">${userName}</p>
                <p class="profile-role">${userRole}</p>
            </div>
            
            <nav class="sidebar-menu">
                <a href="index.html" class="menu-item ${currentPage === 'index.html' ? 'active' : ''}">
                    <i class="fas fa-home"></i> Dashboard
                </a>
                <a href="data_lansia.html" class="menu-item ${currentPage === 'data_lansia.html' ? 'active' : ''}">
                    <i class="fas fa-users"></i> Data Lansia
                </a>
                <a href="from_pemeriksaan.html" class="menu-item ${currentPage === 'from_pemeriksaan.html' ? 'active' : ''}">
                    <i class="fas fa-stethoscope"></i> Form Pemeriksaan
                </a>
                <a href="statistik.html" class="menu-item ${currentPage === 'statistik.html' ? 'active' : ''}">
                    <i class="fas fa-chart-bar"></i> Statistik
                </a>
                <a href="peta.html" class="menu-item ${currentPage === 'peta.html' ? 'active' : ''}">
                    <i class="fas fa-map"></i> Peta Wilayah
                </a>
                <a href="laporan.html" class="menu-item ${currentPage === 'laporan.html' ? 'active' : ''}">
                    <i class="fas fa-file-alt"></i> Laporan
                </a>
                <a href="profile.html" class="menu-item ${currentPage === 'profile.html' ? 'active' : ''}">
                    <i class="fas fa-user"></i> Profile
                </a>
            </nav>

            <button id="logoutBtn" class="logout-btn">
                <i class="fas fa-sign-out-alt"></i> Keluar
            </button>
        `;

        // Tandai sidebar sudah ready
        sidebar.classList.add('ready');

        console.log("✅ Sidebar berhasil di-generate untuk:", userName);

        // Setup event listener untuk logout
        setupLogoutButton();
    }

    // --- FUNGSI: Update nama di header (jika ada) ---
    function updateHeaderDisplay(profile) {
        const userNameDisplay = document.getElementById('userNameDisplay');
        if (userNameDisplay) {
            userNameDisplay.textContent = profile.namaLengkap || profile.email.split('@')[0];
        }
    }

    // --- FUNGSI: Setup event listener untuk logout ---
    function setupLogoutButton() {
        const logoutBtn = document.getElementById('logoutBtn');
        if (!logoutBtn) {
            console.warn("⚠️ Tombol logout tidak ditemukan");
            return;
        }

        logoutBtn.addEventListener('click', handleLogout);
        console.log("✅ Event listener logout dipasang");
    }
    
    // --- FUNGSI: Handle logout ---
    async function handleLogout(e) {
        e.preventDefault();
        
        if (!confirm("Apakah Anda yakin ingin keluar?")) {
            return;
        }

        try {
            await auth.signOut();
            console.log("✅ Logout berhasil");
            window.location.href = 'login.html';
        } catch (error) {
            console.error("❌ Error saat logout:", error);
            alert("Gagal logout. Silakan coba lagi.");
        }
    }

    // --- UTILITY FUNCTIONS ---
    function getDefaultAvatar() {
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

    // Global function untuk update sidebar dari halaman lain
    window.updateSidebarProfile = async function() {
        if (auth.currentUser) {
            try {
                const profileData = await fetchProfileDataFromFirestore(
                    auth.currentUser.uid, 
                    auth.currentUser.email
                );
                generateSidebar(profileData);
                updateHeaderDisplay(profileData);
                console.log("✅ Sidebar profile berhasil di-update");
            } catch (err) {
                console.error("❌ Error update sidebar:", err);
            }
        }
    };
}

// Jalankan inisialisasi sidebar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSidebar);
} else {
    initSidebar();
}