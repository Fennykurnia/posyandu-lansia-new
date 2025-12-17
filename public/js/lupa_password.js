// =========================================================
// FILE: js/lupa_password.js
// Fitur: Mengirim email reset password menggunakan Firebase Authentication
// =========================================================

document.addEventListener('DOMContentLoaded', function() {

    if (typeof window.auth === 'undefined') {
        console.error("FIREBASE ERROR: auth tidak ditemukan. Pastikan firebase-config.js memanggil window.auth");
        return;
    }

    const auth = window.auth;
    const formReset = document.getElementById('resetForm');
    const emailInput = document.getElementById('email');
    const messageDisplay = document.getElementById('resetMessage');

    if (!formReset || !emailInput || !messageDisplay) return;

    formReset.addEventListener('submit', async function(e) {
        e.preventDefault();

        const email = emailInput.value.trim();

        clearMessage();

        if (!email) {
            return showMessage("Email tidak boleh kosong.", "error");
        }

        try {
            await auth.sendPasswordResetEmail(email);

            showMessage(
                `Email reset password telah dikirim ke ${email}. Silakan cek inbox atau folder spam.`,
                "success"
            );

            formReset.reset();

        } catch (error) {
            console.error("Reset Password Error:", error);

            let msg = "Gagal mengirim email reset password.";

            if (error.code === "auth/user-not-found") {
                msg = "Email tidak terdaftar. Silakan periksa kembali.";
            } else if (error.code === "auth/invalid-email") {
                msg = "Format email tidak valid.";
            }

            showMessage(`❌ ${msg}`, "error");
        }
    });

    function clearMessage() {
        messageDisplay.className = "hidden";
        messageDisplay.textContent = "";
    }

    function showMessage(text, type) {
        messageDisplay.textContent = text;
        messageDisplay.classList.remove("hidden");

        if (type === "error") {
            messageDisplay.classList.add("error");
        } else if (type === "success") {
            messageDisplay.classList.add("success");
        }
    }
});
