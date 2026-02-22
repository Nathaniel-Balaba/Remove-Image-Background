/* =====================================================
   payment.js — Stripe Checkout Integration
   ===================================================== */
(() => {
    'use strict';

    const API_BASE = '';

    const upgradeBtn = document.getElementById('upgradeBtn');
    const freeBtn = document.getElementById('freeBtn');

    /* ── Upgrade to Pro ── */
    async function initiateUpgrade() {
        const token = localStorage.getItem('token');
        if (!token) {
            // Prompt login first
            showToast('info', 'Sign in required', 'Please log in or create an account to upgrade.');
            document.getElementById('loginBtn').click();
            return;
        }

        showToast('info', 'Redirecting...', 'Opening secure checkout...');

        try {
            const res = await fetch(`${API_BASE}/api/payment/create-checkout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
            });

            const data = await res.json();

            if (!res.ok) {
                showToast('error', 'Payment Error', data.error || 'Could not start checkout.');
                return;
            }

            if (data.checkout_url) {
                window.location.href = data.checkout_url;
            } else {
                showToast('error', 'Payment Error', 'No checkout URL returned.');
            }
        } catch (err) {
            showToast('error', 'Network Error', 'Could not connect to the server.');
        }
    }

    if (upgradeBtn) upgradeBtn.addEventListener('click', initiateUpgrade);
    if (freeBtn) freeBtn.addEventListener('click', () => {
        document.getElementById('uploadSection').scrollIntoView({ behavior: 'smooth' });
    });

    /* ── Listen for upgrade event from usage banner ── */
    window.addEventListener('openUpgradeModal', initiateUpgrade);

    /* ── Handle payment success/cancel in URL ── */
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    if (paymentStatus === 'success') {
        showToast('success', '🎉 You\'re now Pro!', 'Enjoy unlimited background removals.');
        // Clean URL
        window.history.replaceState({}, '', window.location.pathname);
        // Re-check auth to get updated premium status
        setTimeout(() => window.dispatchEvent(new Event('usageUpdated')), 1000);
    } else if (paymentStatus === 'cancelled') {
        showToast('info', 'Checkout cancelled', 'Your plan was not changed.');
        window.history.replaceState({}, '', window.location.pathname);
    }

    /* ── showToast fallback (in case payment.js loads before app.js) ── */
    function showToast(...args) {
        if (typeof window.showToast === 'function') {
            window.showToast(...args);
        } else {
            setTimeout(() => { if (typeof window.showToast === 'function') window.showToast(...args); }, 500);
        }
    }

})();
