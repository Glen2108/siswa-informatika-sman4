/* ===================================================================
   FIREBASE FIRESTORE & LOCAL STORAGE MODULE
   =================================================================== */

let db = null;
        let useFirebase = false;
        let studentsData = [];
        let appSettings = {
            mode: "MID",
            releaseStatus: "OPEN",
            scheduledDateTime: new Date(Date.now() + 86400000).toISOString().slice(0, 16)
        };
        let isAdminLoggedIn = false;
        let countdownTimerId = null;
        let chartInstanceKelas = null;
        let chartInstancePredikat = null;

        let adminPageSize = 10;
        let adminCurrentPage = 1;
        let adminSortColumn = 'nama';
        let adminSortDirection = 'asc';

        let firebaseConfig = {
            apiKey: "AIzaSyDIRvSMTkTD6jHxmlvL8clTOEBZl55eTA4",
            authDomain: "siswa-informatika-sman4.firebaseapp.com",
            databaseURL: "https://siswa-informatika-sman4-default-rtdb.asia-southeast1.firebasedatabase.app",
            projectId: "siswa-informatika-sman4",
            storageBucket: "siswa-informatika-sman4.firebasestorage.app",
            messagingSenderId: "457118422313",
            appId: "1:457118422313:web:288b153a4e4c8782f7d338"
        };

        function escapeHTML(str = '') {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function calculateSemesterScore(student) {
            const nTugas = Number(student.tugas) || 0;
            const nKuis = Number(student.kuis) || 0;
            const nCatatan = Number(student.catatan) || 0;
            const nPraktek = Number(student.praktek) || 0;
            const nUjian = Number(student.ujianAkhir) || 0;
            return Math.round((nTugas * 0.20) + (nKuis * 0.15) + (nCatatan * 0.10) + (nPraktek * 0.30) + (nUjian * 0.25));
        }

        function getStudentActiveScore(student) {
            return appSettings.mode === "MID"
                ? (Number(student.nilaiMid) || 0)
                : calculateSemesterScore(student);
        }

        function getPredicateInfo(score, kkm = DEFAULT_KKM) {
            const batasA = Math.min(92, kkm + 12);
            const batasB = Math.min(88, kkm + 5);
            if (score >= batasA) return { code: 'A', desc: 'Sangat Baik' };
            if (score >= batasB) return { code: 'B', desc: 'Baik' };
            if (score >= kkm) return { code: 'C', desc: `Cukup (Tuntas KKM ${kkm})` };
            return { code: 'D', desc: `Di Bawah KKM (${kkm}) / Remidi` };
        }

        const swalToast = Swal.mixin({
            toast: true,
            position: 'bottom-end',
            showConfirmButton: false,
            timer: 3200,
            timerProgressBar: true
        });

        function showToast(message, type = 'info') {
            const iconMap = {
                success: 'success',
                error: 'error',
                warning: 'warning',
                info: 'info'
            };
            swalToast.fire({
                icon: iconMap[type] || 'info',
                title: message
            });
        }

        async function confirmDelete(title, text) {
            const res = await Swal.fire({
                title,
                text,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc2626',
                cancelButtonColor: '#475569',
                confirmButtonText: 'Ya, Hapus',
                cancelButtonText: 'Batal'
            });
            return res.isConfirmed;
        }

        async function resetDefaultSpreadsheetData() {
            const res = await Swal.fire({
                title: 'Muat Ulang Data Excel?',
                text: 'Data lokal saat ini akan dikembalikan ke daftar siswa awal dari 3 file Excel (X-2, XI-2, XII-5).',
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#16a34a',
                cancelButtonColor: '#475569',
                confirmButtonText: 'Ya, Muat Ulang',
                cancelButtonText: 'Batal'
            });
            if (!res.isConfirmed) return;
            studentsData = DEFAULT_STUDENTS.map(item => ({ ...item }));
            saveToLocalStorage();
            renderAdminSiswaTable();
            updateAnalyticsCharts();
            showToast("Data 97 siswa dari file Excel berhasil dimuat ulang!", "success");
        }

/* ===================================================================
           2. FIREBASE & LOCAL STORAGE
           =================================================================== */
        function initFirebase() {
            try {
                const savedFbConfig = localStorage.getItem("sman4_firebase_config");
                if (savedFbConfig) {
                    try {
                        firebaseConfig = JSON.parse(savedFbConfig);
                    } catch (e) {
                        console.warn("Invalid stored Firebase config JSON:", e);
                    }
                }

                const isDummyKey = !firebaseConfig.apiKey ||
                    firebaseConfig.apiKey.includes("Dummy") ||
                    firebaseConfig.apiKey === "" ||
                    firebaseConfig.projectId === "sman4manado-info";

                if (isDummyKey) {
                    enableLocalStorageFallback();
                    return;
                }

                if (typeof firebase !== 'undefined' && firebase.initializeApp) {
                    if (!firebase.apps.length) {
                        firebase.initializeApp(firebaseConfig);
                    }
                    db = firebase.firestore();
                    useFirebase = true;
                    document.getElementById('dbStatusBadge').className = "flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-950 text-emerald-300 border border-emerald-800";
                    document.getElementById('dbStatusBadge').innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 mr-1.5"></span><span>Cloud Firestore</span>`;

                    db.collection("siswa_informatika").onSnapshot((snapshot) => {
                        const firebaseStudents = [];
                        snapshot.forEach((doc) => {
                            firebaseStudents.push({ id: doc.id, ...doc.data() });
                        });
                        if (firebaseStudents.length > 0) {
                            studentsData = firebaseStudents;
                            saveToLocalStorage();
                            if (isAdminLoggedIn) {
                                renderAdminSiswaTable();
                                updateAnalyticsCharts();
                            }
                        }
                    }, (err) => {
                        console.warn("Firestore access error, falling back to LocalStorage:", err);
                        enableLocalStorageFallback();
                    });

                    db.collection("pengaturan_informatika").doc("config").onSnapshot((doc) => {
                        if (doc.exists) {
                            appSettings = { ...appSettings, ...doc.data() };
                            saveToLocalStorage();
                            applySettingsUI();
                            if (isAdminLoggedIn) {
                                renderAdminSiswaTable();
                                updateAnalyticsCharts();
                            }
                        }
                    }, (err) => {
                        console.warn("Firestore settings listen error:", err);
                    });
                } else {
                    enableLocalStorageFallback();
                }
            } catch (e) {
                console.warn("Firebase Init Error, using LocalStorage:", e);
                enableLocalStorageFallback();
            }
        }

        function enableLocalStorageFallback() {
            useFirebase = false;
            document.getElementById('dbStatusBadge').className = "flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-950 text-amber-300 border border-amber-800";
            document.getElementById('dbStatusBadge').innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse mr-1.5"></span><span>Local Storage</span>`;
            loadLocalData();
        }

        function loadLocalData() {
            const stored = localStorage.getItem("sman4_students");
            if (stored) {
                studentsData = JSON.parse(stored);
            } else {
                studentsData = DEFAULT_STUDENTS.map(item => ({ ...item }));
                saveToLocalStorage();
            }

            const storedSettings = localStorage.getItem("sman4_settings");
            if (storedSettings) {
                appSettings = { ...appSettings, ...JSON.parse(storedSettings) };
            }
            applySettingsUI();
        }

        function saveToLocalStorage() {
            localStorage.setItem("sman4_students", JSON.stringify(studentsData));
            localStorage.setItem("sman4_settings", JSON.stringify(appSettings));
        }
