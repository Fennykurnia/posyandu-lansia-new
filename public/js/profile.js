// =========================================================
// FILE: js/profile.js (UPDATED VERSION)
// Tujuan: Menangani tampilan dan pembaruan data profil pengguna
// Update: Added About Modal functionality
// =========================================================

document.addEventListener('DOMContentLoaded', function() {
    // Memastikan Firebase tersedia
    if (typeof window.auth === 'undefined' || typeof window.db === 'undefined') {
        console.error("FIREBASE ERROR: Auth atau Firestore tidak terdefinisi.");
        showFirebaseError();
        return;
    }

    console.log('🚀 Profile page loading...');

    const auth = window.auth;
    const db = window.db;

    // Referensi elemen DOM
    const profileForm = document.getElementById('profileForm');
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileHeaderAvatar = document.getElementById('profileHeaderAvatar');
    const currentPhoto = document.getElementById('currentPhoto');
    const photoInput = document.getElementById('photoInput');
    const namaLengkapInput = document.getElementById('namaLengkap');
    const roleInput = document.getElementById('role');

    // --- ABOUT MODAL FUNCTIONALITY ---
    const btnTentang = document.getElementById('btnTentang');
    const aboutModal = document.getElementById('aboutModal');
    const closeAboutModal = document.getElementById('closeAboutModal');

    // Open About Modal
    if (btnTentang) {
        btnTentang.addEventListener('click', function() {
            aboutModal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        });
    }

    // Close About Modal
    if (closeAboutModal) {
        closeAboutModal.addEventListener('click', function() {
            aboutModal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });
    }

    // Close modal when clicking outside
    if (aboutModal) {
        aboutModal.addEventListener('click', function(e) {
            if (e.target === aboutModal) {
                aboutModal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    }

    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && aboutModal.style.display === 'flex') {
            aboutModal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    });

    // PENTING: Gunakan onAuthStateChanged untuk menunggu Firebase Auth ready
    auth.onAuthStateChanged(async function(user) {
        if (!user) {
            console.warn("⚠️ User tidak terdeteksi, redirect ke login...");
            window.location.href = 'login.html';
            return;
        }

        console.log("✅ User detected:", user.email);
        initProfilePage(user);
    });

    // --- FUNGSI UTAMA UNTUK INISIALISASI HALAMAN PROFILE ---
    function initProfilePage(user) {
        const uid = user.uid;
        const userRef = db.collection('puskesmas_users').doc(uid);

        // Set email (tidak akan berubah)
        if (profileEmail) {
            profileEmail.innerHTML = `<i class="fas fa-envelope"></i> ${user.email}`;
        }

        // --- 1. MUAT DATA PROFIL DARI FIRESTORE ---
        async function loadProfileData() {
            try {
                console.log('📊 Mengambil data profil dari Firestore...');
                
                // Tampilkan loading state
                showLoadingState();
                
                const doc = await userRef.get();
                
                // Buat dokumen baru jika belum ada
                if (!doc.exists) {
                    console.warn("⚠️ Dokumen user belum ada, membuat dokumen baru...");
                    
                    const defaultUserData = {
                        namaLengkap: user.displayName || user.email.split('@')[0],
                        email: user.email,
                        role: 'Petugas Puskesmas',
                        photo: getDefaultAvatar(),
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    };
                    
                    await userRef.set(defaultUserData);
                    console.log("✅ Dokumen user berhasil dibuat!");
                    
                    updateUIWithProfileData(defaultUserData);
                    return;
                }
                
                // Load data dari Firestore
                const profileData = doc.data();
                console.log('✅ Data profil berhasil dimuat');
                updateUIWithProfileData(profileData);
                    
            } catch (error) {
                console.error("❌ Gagal memuat data profil:", error);
                showError("Gagal memuat data profil. Silakan refresh halaman.");
            }
        }

        // --- FUNGSI: Show Loading State ---
        function showLoadingState() {
            const spinner = '<i class="fas fa-spinner fa-spin"></i> Loading...';
            if (profileName) profileName.innerHTML = spinner;
        }

        // --- FUNGSI: Show Error State ---
        function showError(message) {
            const errorIcon = '<i class="fas fa-exclamation-triangle"></i>';
            if (profileName) {
                profileName.innerHTML = `${errorIcon} Error`;
                profileName.style.color = '#e74a3b';
            }
            
            // Tampilkan alert
            setTimeout(() => {
                alert(`❌ ${message}`);
            }, 100);
        }

        // --- HELPER: Update UI dengan data profile ---
        function updateUIWithProfileData(profileData) {
            const displayName = profileData.namaLengkap || user.displayName || user.email.split('@')[0];
            
            // Update nama dengan animasi fade-in
            if (profileName) {
                profileName.style.opacity = '0';
                setTimeout(() => {
                    profileName.textContent = displayName;
                    profileName.style.opacity = '1';
                    profileName.style.transition = 'opacity 0.3s ease';
                }, 100);
            }
            
            // Update foto profile
            const photoURL = profileData.photo || getDefaultAvatar();
            if (profileHeaderAvatar) {
                profileHeaderAvatar.src = photoURL;
                profileHeaderAvatar.onerror = () => {
                    console.warn('⚠️ Gagal load foto header, gunakan default');
                    profileHeaderAvatar.src = getDefaultAvatar();
                };
            }
            if (currentPhoto) {
                currentPhoto.src = photoURL;
                currentPhoto.onerror = () => {
                    console.warn('⚠️ Gagal load foto current, gunakan default');
                    currentPhoto.src = getDefaultAvatar();
                };
            }
            
            // Update form fields
            if (namaLengkapInput) {
                namaLengkapInput.value = profileData.namaLengkap || '';
            }
            if (roleInput) {
                roleInput.value = profileData.role || 'Petugas Puskesmas';
            }
            
            console.log("✅ UI berhasil diupdate dengan data profil");
        }

        // --- 2. HANDLE UPLOAD FOTO ---
        if (photoInput) {
            photoInput.addEventListener('change', async function(e) {
                const file = e.target.files[0];
                if (!file) return;

                // Validasi tipe file
                if (!file.type.startsWith('image/')) {
                    alert('⚠️ File harus berupa gambar (JPG, PNG, dll)!');
                    photoInput.value = '';
                    return;
                }

                // Validasi ukuran file (max 2MB)
                if (file.size > 2 * 1024 * 1024) {
                    alert('⚠️ Ukuran file maksimal 2MB!');
                    photoInput.value = '';
                    return;
                }

                console.log('📸 Memproses upload foto...');

                const reader = new FileReader();
                reader.onload = async function(event) {
                    const base64Image = event.target.result;
                    
                    try {
                        // Update preview langsung
                        if (currentPhoto) {
                            currentPhoto.style.opacity = '0.5';
                            currentPhoto.src = base64Image;
                            setTimeout(() => {
                                currentPhoto.style.opacity = '1';
                                currentPhoto.style.transition = 'opacity 0.3s ease';
                            }, 100);
                        }
                        if (profileHeaderAvatar) {
                            profileHeaderAvatar.style.opacity = '0.5';
                            profileHeaderAvatar.src = base64Image;
                            setTimeout(() => {
                                profileHeaderAvatar.style.opacity = '1';
                                profileHeaderAvatar.style.transition = 'opacity 0.3s ease';
                            }, 100);
                        }

                        // Simpan ke Firestore
                        await userRef.update({
                            photo: base64Image,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });

                        console.log("✅ Foto profile berhasil diupdate ke Firestore");

                        // Update sidebar jika fungsi tersedia
                        if (window.updateSidebarProfile) {
                            window.updateSidebarProfile();
                        }

                        // Tampilkan notifikasi sukses
                        showSuccessNotification('Foto profile berhasil diupdate!');

                    } catch (error) {
                        console.error("❌ Error upload foto:", error);
                        alert('❌ Gagal upload foto: ' + error.message);
                        
                        // Kembalikan foto ke sebelumnya
                        const doc = await userRef.get();
                        if (doc.exists) {
                            const oldPhoto = doc.data().photo || getDefaultAvatar();
                            if (currentPhoto) currentPhoto.src = oldPhoto;
                            if (profileHeaderAvatar) profileHeaderAvatar.src = oldPhoto;
                        }
                    }
                };
                
                reader.onerror = function() {
                    console.error("❌ Error membaca file");
                    alert('❌ Gagal membaca file. Silakan coba lagi.');
                };
                
                reader.readAsDataURL(file);
            });
        }

        // --- 3. UPDATE DATA PROFIL (SUBMIT FORM) ---
        if (profileForm) {
            profileForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const btnSubmit = profileForm.querySelector('button[type="submit"]');
                if (!btnSubmit) return;

                // Validasi input
                const namaLengkap = namaLengkapInput?.value.trim();
                
                if (!namaLengkap) {
                    alert('⚠️ Nama lengkap tidak boleh kosong!');
                    namaLengkapInput.focus();
                    return;
                }

                // Disable button dan tampilkan loading
                btnSubmit.disabled = true;
                const originalHTML = btnSubmit.innerHTML;
                btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';

                const updateData = {
                    namaLengkap: namaLengkap,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                };

                try {
                    console.log('💾 Menyimpan data profil...');

                    // Update Firebase Auth display name
                    await user.updateProfile({ displayName: namaLengkap });
                    console.log("✅ Firebase Auth display name berhasil diupdate");

                    // Update Firestore
                    await userRef.update(updateData);
                    console.log("✅ Firestore profile berhasil diupdate");

                    // Update UI
                    if (profileName) {
                        profileName.style.opacity = '0';
                        setTimeout(() => {
                            profileName.textContent = namaLengkap;
                            profileName.style.opacity = '1';
                        }, 100);
                    }

                    // Update sidebar jika fungsi tersedia
                    if (window.updateSidebarProfile) {
                        window.updateSidebarProfile();
                    }

                    // Tampilkan notifikasi sukses
                    showSuccessNotification('Profil berhasil diperbarui!');

                } catch (error) {
                    console.error("❌ Error updating profile:", error);
                    alert(`❌ Gagal memperbarui profil: ${error.message}`);
                } finally {
                    // Kembalikan button ke state normal
                    btnSubmit.disabled = false;
                    btnSubmit.innerHTML = originalHTML;
                }
            });
        }

        // --- LOAD DATA SAAT HALAMAN PERTAMA KALI DIBUKA ---
        loadProfileData();
    }

    // --- UTILITY FUNCTIONS ---

    // Fungsi: Show Firebase Error
    function showFirebaseError() {
        if (profileName) {
            profileName.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error';
            profileName.style.color = '#e74a3b';
        }
        if (profileEmail) {
            profileEmail.innerHTML = '<i class="fas fa-exclamation-circle"></i> Firebase Error';
            profileEmail.style.color = '#e74a3b';
        }
        
        setTimeout(() => {
            alert('❌ Firebase belum siap. Silakan refresh halaman.');
        }, 100);
    }

    // Fungsi: Get Default Avatar
    function getDefaultAvatar() {
        return 'data:image/svg+xml,' + encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="50" fill="#009879"/>
                <circle cx="50" cy="35" r="18" fill="white"/>
                <ellipse cx="50" cy="75" rx="25" ry="20" fill="white"/>
            </svg>
        `);
    }

    // Fungsi: Show Success Notification (Simple Alert dengan delay)
    function showSuccessNotification(message) {
        setTimeout(() => {
            alert(`✅ ${message}`);
        }, 100);
    }

    console.log("✅ Profile.js loaded and waiting for auth state");
});

// =========================================================
// INJECT CSS untuk About Modal
// =========================================================
const aboutModalStyle = document.createElement('style');
aboutModalStyle.textContent = `
    /* About Button */
    .btn-about {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 24px;
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        border: none;
        border-radius: 8px;
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        box-shadow: 0 2px 8px rgba(0, 152, 121, 0.3);
    }
    
    .btn-about:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 152, 121, 0.4);
    }
    
    .btn-about i {
        font-size: 18px;
    }

    /* Modal Overlay */
    .modal-overlay {
        display: none;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(5px);
        z-index: 9999;
        align-items: center;
        justify-content: center;
        padding: 20px;
        overflow-y: auto;
    }

    /* Modal Content */
    .modal-content {
        background: white;
        border-radius: 16px;
        max-width: 800px;
        width: 100%;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        animation: modalSlideIn 0.3s ease;
    }

    @keyframes modalSlideIn {
        from {
            opacity: 0;
            transform: translateY(-50px) scale(0.9);
        }
        to {
            opacity: 1;
            transform: translateY(0) scale(1);
        }
    }

    /* Modal Header */
    .modal-header {
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        padding: 25px 30px;
        display: flex;
        align-items: center;
        gap: 15px;
        position: relative;
    }

    .modal-header-icon {
        width: 50px;
        height: 50px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24px;
    }

    .modal-header h2 {
        flex: 1;
        margin: 0;
        font-size: 24px;
    }

    .modal-close {
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
    }

    .modal-close:hover {
        background: rgba(255, 255, 255, 0.3);
        transform: rotate(90deg);
    }

    /* Modal Body */
    .modal-body {
        padding: 30px;
    }

    /* About Logo */
    .about-logo {
        text-align: center;
        margin-bottom: 35px;
        padding-bottom: 25px;
        border-bottom: 2px solid #f0f0f0;
    }

    .logo-circle {
        width: 100px;
        height: 100px;
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 20px;
        font-size: 48px;
        color: white;
        box-shadow: 0 8px 20px rgba(0, 152, 121, 0.3);
    }

    .about-logo h3 {
        font-size: 22px;
        color: #1e2a38;
        margin: 0;
    }

    /* About Section */
    .about-section {
        margin-bottom: 30px;
    }

    .about-section h4 {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 18px;
        color: #1e2a38;
        margin-bottom: 15px;
        padding-bottom: 10px;
        border-bottom: 2px solid #f0f0f0;
    }

    .about-section h4 i {
        color: #009879;
        font-size: 20px;
    }

    .about-section p {
        color: #666;
        line-height: 1.8;
        margin: 0;
    }

    /* Feature List */
    .feature-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 15px;
    }

    .feature-list li {
        display: flex;
        align-items: flex-start;
        gap: 15px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 10px;
        border-left: 4px solid #009879;
        transition: all 0.3s ease;
    }

    .feature-list li:hover {
        background: #e8f5f2;
        transform: translateX(5px);
    }

    .feature-list li > i {
        font-size: 24px;
        color: #009879;
        margin-top: 2px;
    }

    .feature-list li > div {
        flex: 1;
    }

    .feature-list li strong {
        display: block;
        color: #1e2a38;
        margin-bottom: 5px;
        font-size: 15px;
    }

    .feature-list li span {
        display: block;
        color: #666;
        font-size: 13px;
    }

    /* Tech Stack */
    .tech-stack {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
    }

    .tech-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        border-radius: 8px;
        font-size: 14px;
        font-weight: 600;
        color: #1e2a38;
        border: 2px solid #dee2e6;
        transition: all 0.3s ease;
    }

    .tech-badge:hover {
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        color: white;
        border-color: #009879;
        transform: translateY(-2px);
    }

    .tech-badge i {
        font-size: 18px;
    }

    /* Developer Section */
    .developer-section {
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        padding: 25px;
        border-radius: 12px;
        margin-top: 30px;
    }

    .developer-card {
        display: flex;
        align-items: center;
        gap: 20px;
        background: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .developer-icon {
        width: 70px;
        height: 70px;
        background: linear-gradient(135deg, #009879 0%, #00b894 100%);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32px;
        color: white;
        flex-shrink: 0;
    }

    .developer-info h5 {
        margin: 0 0 5px 0;
        font-size: 20px;
        color: #1e2a38;
    }

    .developer-info p {
        margin: 0 0 10px 0;
        color: #666;
        font-size: 14px;
    }

    .developer-meta {
        display: flex;
        gap: 15px;
        margin-top: 10px;
    }

    .developer-meta span {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: #666;
    }

    .developer-meta i {
        color: #009879;
    }

    /* About Footer */
    .about-footer {
        margin-top: 30px;
        padding-top: 20px;
        border-top: 2px solid #f0f0f0;
        text-align: center;
    }

    .about-footer p {
        color: #666;
        margin: 0;
        font-size: 14px;
    }

    /* Responsive */
    @media (max-width: 768px) {
        .modal-content {
            max-width: 95%;
        }

        .modal-body {
            padding: 20px;
        }

        .btn-about span {
            display: none;
        }

        .btn-about {
            padding: 12px;
            width: 48px;
            height: 48px;
            justify-content: center;
        }

        .developer-card {
            flex-direction: column;
            text-align: center;
        }

        .tech-stack {
            justify-content: center;
        }
    }
`;
document.head.appendChild(aboutModalStyle);