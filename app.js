/* ===================================================================
   MAIN ENTRY POINT & TAB NAVIGATION
   =================================================================== */

/* ===================================================================
           3. INITIALIZATION & NAVIGATION
           =================================================================== */
        window.addEventListener('DOMContentLoaded', () => {
            initFirebase();
            if (!useFirebase) loadLocalData();

            setupAutocomplete();
            setupCountdownTimer();
            lucide.createIcons();

            document.getElementById('settingReleaseDateTime').value = appSettings.scheduledDateTime;
        });

        function switchTab(tab) {
            document.getElementById('portalTab').classList.toggle('hidden', tab !== 'portal');
            document.getElementById('adminTab').classList.toggle('hidden', tab !== 'admin');

            const portalBtn = document.getElementById('navPortalBtn');
            const adminBtn = document.getElementById('navAdminBtn');

            if (tab === 'portal') {
                portalBtn.className = "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-all bg-emerald-600 text-white hover:bg-emerald-500";
                adminBtn.className = "flex items-center px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-all";
                if (typeof lucide !== 'undefined') lucide.createIcons();
            } else {
                adminBtn.className = "flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-all bg-emerald-600 text-white hover:bg-emerald-500";
                portalBtn.className = "flex items-center px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-all";
                if (isAdminLoggedIn) {
                    renderAdminSiswaTable();
                    updateAnalyticsCharts();
                }
                if (typeof lucide !== 'undefined') lucide.createIcons();
            }
        }

        /* ===================================================================
