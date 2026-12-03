/* ===================================================================
   PANEL ADMIN, CRUD SISWA, PENGATURAN & ANALYTICS MODULE
   =================================================================== */

/* ===================================================================
           6. ADMIN AUTHENTICATION & TABS
           =================================================================== */
        function handleAdminLogin(e) {
            e.preventDefault();
            const inputPin = document.getElementById('adminPinInput').value;

            if (inputPin === ADMIN_PIN) {
                isAdminLoggedIn = true;
                document.getElementById('adminAuthLock').classList.add('hidden');
                document.getElementById('adminContent').classList.remove('hidden');
                document.getElementById('adminPinInput').value = '';
                showToast("Berhasil masuk ke Panel Admin Guru!", "success");
                renderAdminSiswaTable();
                updateAnalyticsCharts();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'PIN Salah',
                    text: 'PIN keamanan admin tidak sesuai. Akses ditolak.',
                    confirmButtonColor: '#dc2626'
                });
            }
        }

        function logoutAdmin() {
            isAdminLoggedIn = false;
            document.getElementById('adminAuthLock').classList.remove('hidden');
            document.getElementById('adminContent').classList.add('hidden');
            showToast("Anda telah keluar dari Panel Admin.", "info");
        }

        function switchAdminSubTab(sub) {
            document.getElementById('subTabAnalytics').classList.toggle('hidden', sub !== 'analytics');
            document.getElementById('subTabSiswa').classList.toggle('hidden', sub !== 'siswa');
            document.getElementById('subTabSettings').classList.toggle('hidden', sub !== 'settings');

            const activeClass = "px-4 py-2.5 text-sm font-bold border-b-2 border-emerald-600 text-emerald-600 transition-all flex items-center gap-1.5";
            const inactiveClass = "px-4 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-800 border-b-2 border-transparent transition-all flex items-center gap-1.5";

            document.getElementById('subTabAnalyticsBtn').className = sub === 'analytics' ? activeClass : inactiveClass;
            document.getElementById('subTabSiswaBtn').className = sub === 'siswa' ? activeClass : inactiveClass;
            document.getElementById('subTabSettingsBtn').className = sub === 'settings' ? activeClass : inactiveClass;

            if (sub === 'analytics') updateAnalyticsCharts();
        }

        /* ===================================================================

/* ===================================================================
           7. ADMIN CRUD SISWA
           =================================================================== */
        function renderAdminSiswaTable() {
            const tbody = document.getElementById('adminSiswaTableBody');
            tbody.innerHTML = '';

            const filterKelas = document.getElementById('adminFilterKelas').value;
            const searchQuery = document.getElementById('adminSearchInput').value.toLowerCase();

            const filtered = studentsData.filter(s => {
                const matchKelas = filterKelas ? s.kelas === filterKelas : true;
                const matchQuery = s.nama.toLowerCase().includes(searchQuery);
                return matchKelas && matchQuery;
            });

            filtered.sort((a, b) => {
                let valA, valB;
                if (adminSortColumn === 'score') {
                    valA = getStudentActiveScore(a);
                    valB = getStudentActiveScore(b);
                } else if (adminSortColumn === 'status') {
                    valA = getStudentActiveScore(a) >= getKKMByClass(a.kelas) ? 1 : 0;
                    valB = getStudentActiveScore(b) >= getKKMByClass(b.kelas) ? 1 : 0;
                } else {
                    valA = a[adminSortColumn] || '';
                    valB = b[adminSortColumn] || '';
                }

                let res = 0;
                if (typeof valA === 'number' && typeof valB === 'number') {
                    res = valA - valB;
                } else {
                    res = String(valA).localeCompare(String(valB), 'id', { numeric: true, sensitivity: 'base' });
                }

                return adminSortDirection === 'asc' ? res : -res;
            });

            updateSortHeaderIcons();

            const totalEntries = filtered.length;
            const totalPages = Math.ceil(totalEntries / adminPageSize) || 1;
            if (adminCurrentPage > totalPages) adminCurrentPage = totalPages;
            if (adminCurrentPage < 1) adminCurrentPage = 1;

            const startIndex = totalEntries === 0 ? 0 : (adminCurrentPage - 1) * adminPageSize;
            const endIndex = Math.min(startIndex + adminPageSize, totalEntries);
            const pageStudents = filtered.slice(startIndex, endIndex);

            if (totalEntries === 0) {
                tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-400 font-medium">Tidak ada data siswa ditemukan.</td></tr>`;
            } else {
                pageStudents.forEach(s => {
                    const score = getStudentActiveScore(s);
                    const kkm = getKKMByClass(s.kelas);
                    const isTuntas = score >= kkm;

                    const tr = document.createElement('tr');
                    tr.className = "hover:bg-slate-50 transition-all";
                    tr.innerHTML = `
                        <td class="p-3 font-bold text-slate-800">${escapeHTML(s.nama)}</td>
                        <td class="p-3 text-slate-600 max-w-xs truncate" title="${escapeHTML(s.catatanGuru || '-')}">${escapeHTML(s.catatanGuru || '-')}</td>
                        <td class="p-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">${escapeHTML(s.kelas)} <span class="text-slate-400">(KKM ${kkm})</span></span></td>
                        <td class="p-3 text-center font-bold text-blue-600">${escapeHTML(s.nilaiMid || 0)}</td>
                        <td class="p-3 text-center font-bold text-emerald-600">${escapeHTML(score)}</td>
                        <td class="p-3 text-center">
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isTuntas ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
                                ${isTuntas ? 'TUNTAS' : 'REMIDI'}
                            </span>
                        </td>
                        <td class="p-3 text-right space-x-1">
                            <button onclick="editSiswa(${JSON.stringify(s.id)})" class="p-1.5 hover:bg-slate-200 text-slate-600 rounded-lg" title="Edit Data">
                                <i data-lucide="edit-3" class="w-4 h-4"></i>
                            </button>
                            <button onclick="deleteSiswa(${JSON.stringify(s.id)})" class="p-1.5 hover:bg-rose-100 text-rose-600 rounded-lg" title="Hapus Data">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </td>
                    `;
                    tbody.appendChild(tr);
                });
            }

            renderPaginationUI(totalEntries, startIndex, endIndex, totalPages);
            lucide.createIcons();
        }

        function resetPageAndRenderTable() {
            adminCurrentPage = 1;
            renderAdminSiswaTable();
        }

        function changeAdminEntriesPerPage() {
            adminPageSize = parseInt(document.getElementById('adminEntriesPerPage').value, 10) || 10;
            adminCurrentPage = 1;
            renderAdminSiswaTable();
        }

        function handleTableSort(column) {
            if (adminSortColumn === column) {
                adminSortDirection = adminSortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                adminSortColumn = column;
                adminSortDirection = 'asc';
            }
            renderAdminSiswaTable();
        }

        function goToAdminPage(page) {
            adminCurrentPage = page;
            renderAdminSiswaTable();
        }

        function updateSortHeaderIcons() {
            const cols = ['nama', 'kelas', 'nilaiMid', 'score', 'status'];
            cols.forEach(col => {
                const icon = document.getElementById(`sortIcon_${col}`);
                if (!icon) return;
                if (adminSortColumn === col) {
                    icon.className = `w-3.5 h-3.5 text-emerald-400 font-bold ${adminSortDirection === 'asc' ? '' : 'rotate-180 transition-transform'}`;
                    icon.setAttribute('data-lucide', adminSortDirection === 'asc' ? 'arrow-up-narrow-wide' : 'arrow-down-narrow-wide');
                } else {
                    icon.className = 'w-3.5 h-3.5 opacity-40';
                    icon.setAttribute('data-lucide', 'arrow-up-down');
                }
            });
        }

        function renderPaginationUI(totalEntries, startIndex, endIndex, totalPages) {
            const infoEl = document.getElementById('adminPaginationInfo');
            const controlsEl = document.getElementById('adminPaginationControls');
            if (!infoEl || !controlsEl) return;

            if (totalEntries === 0) {
                infoEl.innerHTML = `Menampilkan <b>0</b> data`;
                controlsEl.innerHTML = '';
                return;
            }

            infoEl.innerHTML = `Menampilkan <b>${startIndex + 1}</b> - <b>${endIndex}</b> dari <b>${totalEntries}</b> data siswa`;

            let buttonsHtml = `
                <button onclick="goToAdminPage(${adminCurrentPage - 1})" ${adminCurrentPage === 1 ? 'disabled' : ''} 
                        class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-semibold flex items-center gap-1 text-xs">
                    <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
                    <span class="hidden sm:inline">Sebelumnya</span>
                </button>
            `;

            let startPage = Math.max(1, adminCurrentPage - 2);
            const endPage = Math.min(totalPages, startPage + 4);
            if (endPage - startPage < 4) {
                startPage = Math.max(1, endPage - 4);
            }

            for (let i = startPage; i <= endPage; i++) {
                const isActive = i === adminCurrentPage;
                buttonsHtml += `
                    <button onclick="goToAdminPage(${i})" 
                            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isActive ? 'bg-emerald-600 text-white shadow' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'}">
                        ${i}
                    </button>
                `;
            }

            buttonsHtml += `
                <button onclick="goToAdminPage(${adminCurrentPage + 1})" ${adminCurrentPage === totalPages ? 'disabled' : ''} 
                        class="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all font-semibold flex items-center gap-1 text-xs">
                    <span class="hidden sm:inline">Selanjutnya</span>
                    <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                </button>
            `;

            controlsEl.innerHTML = buttonsHtml;
        }

        function openSiswaModal(id = null) {
            document.getElementById('siswaForm').reset();
            document.getElementById('formSiswaId').value = '';
            document.getElementById('modalTitle').innerText = id ? 'Edit Data Siswa' : 'Tambah Siswa Baru';

            if (id) {
                const s = studentsData.find(x => x.id === id);
                if (s) {
                    document.getElementById('formSiswaId').value = s.id;
                    document.getElementById('formNama').value = s.nama;
                    document.getElementById('formKelas').value = CLASS_KKM[s.kelas] ? s.kelas : "X-2";
                    document.getElementById('formNilaiMid').value = s.nilaiMid || 0;
                    document.getElementById('formNilaiTugas').value = s.tugas || 0;
                    document.getElementById('formNilaiKuis').value = s.kuis || 0;
                    document.getElementById('formNilaiCatatan').value = s.catatan || 0;
                    document.getElementById('formNilaiPraktek').value = s.praktek || 0;
                    document.getElementById('formNilaiUjianAkhir').value = s.ujianAkhir || 0;
                    document.getElementById('formCatatan').value = s.catatanGuru || '';
                }
            }

            document.getElementById('siswaModal').classList.remove('hidden');
        }

        function closeSiswaModal() {
            document.getElementById('siswaModal').classList.add('hidden');
        }

        function editSiswa(id) {
            openSiswaModal(id);
        }

        async function handleSaveSiswa(e) {
            e.preventDefault();
            const currentId = document.getElementById('formSiswaId').value;
            const namaInput = document.getElementById('formNama').value.trim().toUpperCase();
            const kelasInput = document.getElementById('formKelas').value;

            const duplicateNamaKelas = studentsData.find(s => s.id !== currentId && s.nama.toUpperCase() === namaInput && s.kelas === kelasInput);
            if (duplicateNamaKelas) {
                showToast(`Siswa "${namaInput}" sudah terdaftar di kelas ${kelasInput}`, "warning");
                return;
            }

            const scoreFields = [
                { id: 'formNilaiMid', label: 'Nilai Murni MID' },
                { id: 'formNilaiTugas', label: 'Tugas' },
                { id: 'formNilaiKuis', label: 'Kuis' },
                { id: 'formNilaiCatatan', label: 'Catatan' },
                { id: 'formNilaiPraktek', label: 'Praktek' },
                { id: 'formNilaiUjianAkhir', label: 'Ujian Akhir' }
            ];

            const scores = {};
            for (const field of scoreFields) {
                const rawVal = document.getElementById(field.id).value.trim();
                const numVal = Number(rawVal);

                if (rawVal === '' || Number.isNaN(numVal) || numVal < 0 || numVal > 100) {
                    await Swal.fire({
                        icon: 'warning',
                        title: 'Nilai Tidak Valid',
                        text: `${field.label} harus berupa angka antara 0 sampai 100.`,
                        confirmButtonColor: '#16a34a'
                    });
                    document.getElementById(field.id).focus();
                    return;
                }
                scores[field.id] = numVal;
            }

            const allZero = Object.values(scores).every(v => v === 0);
            if (allZero) {
                const res = await Swal.fire({
                    title: 'Semua Nilai Masih 0',
                    text: 'Apakah Anda yakin ingin menyimpan data siswa dengan seluruh nilai bernilai 0?',
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonColor: '#16a34a',
                    cancelButtonColor: '#475569',
                    confirmButtonText: 'Ya, Tetap Simpan',
                    cancelButtonText: 'Periksa Lagi'
                });
                if (!res.isConfirmed) return;
            }

            const id = currentId || String(Date.now());
            const payload = {
                nama: namaInput,
                kelas: kelasInput,
                nilaiMid: scores.formNilaiMid,
                tugas: scores.formNilaiTugas,
                kuis: scores.formNilaiKuis,
                catatan: scores.formNilaiCatatan,
                praktek: scores.formNilaiPraktek,
                ujianAkhir: scores.formNilaiUjianAkhir,
                catatanGuru: document.getElementById('formCatatan').value.trim()
            };

            if (useFirebase && db) {
                try {
                    await db.collection("siswa_informatika").doc(id).set(payload, { merge: true });
                    showToast("Data tersimpan ke Cloud Firestore!", "success");
                } catch (err) {
                    showToast("Gagal menyimpan ke Firestore: " + err.message, "error");
                }
            } else {
                const idx = studentsData.findIndex(s => s.id === id);
                if (idx >= 0) {
                    studentsData[idx] = { id, ...payload };
                } else {
                    studentsData.push({ id, ...payload });
                }
                saveToLocalStorage();
                renderAdminSiswaTable();
                updateAnalyticsCharts();
                showToast("Data siswa tersimpan di Local Storage!", "success");
            }

            closeSiswaModal();
        }

        async function deleteSiswa(id) {
            const ok = await confirmDelete("Hapus Data Siswa?", "Data nilai siswa yang dihapus tidak dapat dikembalikan.");
            if (!ok) return;

            if (useFirebase && db) {
                try {
                    await db.collection("siswa_informatika").doc(id).delete();
                    showToast("Data siswa terhapus dari Cloud Firestore!", "info");
                } catch (err) {
                    showToast("Gagal menghapus data: " + err.message, "error");
                }
            } else {
                studentsData = studentsData.filter(s => s.id !== id);
                saveToLocalStorage();
                renderAdminSiswaTable();
                updateAnalyticsCharts();
                showToast("Data siswa terhapus!", "info");
            }
        }

        /* ===================================================================

/* ===================================================================
           8. SETTINGS & RELEASE CONTROL
           =================================================================== */
        function applySettingsUI() {
            const modeText = document.getElementById('modeText');
            modeText.innerText = appSettings.mode === "MID" ? "MODE: UJIAN MID" : "MODE: AKHIR SEMESTER";

            const radios = document.getElementsByName('assessmentMode');
            radios.forEach(r => {
                r.checked = (r.value === appSettings.mode);
            });

            document.getElementById('settingReleaseStatus').value = appSettings.releaseStatus;
            document.getElementById('settingReleaseDateTime').value = appSettings.scheduledDateTime;

            const savedFbConfig = localStorage.getItem("sman4_firebase_config");
            if (savedFbConfig) {
                document.getElementById('settingFirebaseConfigInput').value = savedFbConfig;
            }

            toggleScheduledDateInput();
            setupCountdownTimer();
        }

        function saveFirebaseConfig() {
            const raw = document.getElementById('settingFirebaseConfigInput').value.trim();
            if (!raw) {
                showToast("Masukkan JSON konfigurasi Firebase yang valid", "warning");
                return;
            }
            try {
                const parsed = JSON.parse(raw);
                if (!parsed.apiKey || !parsed.projectId) {
                    showToast("Konfigurasi harus memiliki apiKey & projectId", "error");
                    return;
                }
                localStorage.setItem("sman4_firebase_config", JSON.stringify(parsed));
                showToast("Konfigurasi Firebase disimpan! Memuat ulang...", "success");
                setTimeout(() => location.reload(), 800);
            } catch (e) {
                showToast("Format JSON Firebase Config tidak valid!", "error");
            }
        }

        function resetFirebaseConfig() {
            localStorage.removeItem("sman4_firebase_config");
            document.getElementById('settingFirebaseConfigInput').value = '';
            showToast("Kembali ke mode Local Storage. Memuat ulang...", "info");
            setTimeout(() => location.reload(), 800);
        }

        function toggleScheduledDateInput() {
            const status = document.getElementById('settingReleaseStatus').value;
            document.getElementById('scheduledDateGroup').classList.toggle('hidden', status !== 'SCHEDULED');
        }

        async function updateModeSetting(newMode) {
            appSettings.mode = newMode;
            saveToLocalStorage();

            if (useFirebase && db) {
                try {
                    await db.collection("pengaturan_informatika").doc("config").set(appSettings, { merge: true });
                } catch (err) {
                    console.warn("Gagal menyimpan mode ke Firestore:", err);
                }
            }

            applySettingsUI();
            showToast(`Mode Assessment diubah ke: ${newMode}`, "info");
            if (isAdminLoggedIn) {
                renderAdminSiswaTable();
                updateAnalyticsCharts();
            }
        }

        async function saveReleaseSettings() {
            appSettings.releaseStatus = document.getElementById('settingReleaseStatus').value;
            appSettings.scheduledDateTime = document.getElementById('settingReleaseDateTime').value;
            saveToLocalStorage();

            if (useFirebase && db) {
                try {
                    await db.collection("pengaturan_informatika").doc("config").set(appSettings, { merge: true });
                    showToast("Pengaturan Release berhasil disinkronkan ke Cloud!", "success");
                } catch (err) {
                    showToast("Gagal menyinkronkan ke Cloud: " + err.message, "error");
                }
            } else {
                showToast("Pengaturan Release disimpan di Local Storage!", "success");
            }

            applySettingsUI();
        }

        /* ===================================================================

/* ===================================================================
           9. ANALYTICS & CHART.JS
           =================================================================== */
        function updateAnalyticsCharts() {
            if (studentsData.length === 0) return;

            const total = studentsData.length;
            let totalScoreAcc = 0;
            let totalTuntas = 0;
            let totalBelum = 0;

            const predikatCounts = { A: 0, B: 0, C: 0, D: 0 };
            const kelasScores = {};

            studentsData.forEach(s => {
                const score = getStudentActiveScore(s);
                const kkm = getKKMByClass(s.kelas);
                totalScoreAcc += score;
                if (score >= kkm) totalTuntas++;
                else totalBelum++;

                const pred = getPredicateInfo(score, kkm).code;
                if (predikatCounts[pred] !== undefined) predikatCounts[pred]++;

                if (!kelasScores[s.kelas]) {
                    kelasScores[s.kelas] = { sum: 0, count: 0 };
                }
                kelasScores[s.kelas].sum += score;
                kelasScores[s.kelas].count += 1;
            });

            document.getElementById('statTotalSiswa').innerText = total;
            document.getElementById('statRataRata').innerText = (totalScoreAcc / total).toFixed(1);
            document.getElementById('statTotalTuntas').innerText = totalTuntas;
            document.getElementById('statPersenTuntas').innerText = `${((totalTuntas / total) * 100).toFixed(0)}% dari Total`;
            document.getElementById('statTotalBelum').innerText = totalBelum;
            document.getElementById('statPersenBelum').innerText = `${((totalBelum / total) * 100).toFixed(0)}% Perlu Remidi`;

            const kelasOrder = ["X-2", "XI-2", "XII-5"];
            const kelasLabels = Object.keys(kelasScores).sort((a, b) => {
                const idxA = kelasOrder.indexOf(a);
                const idxB = kelasOrder.indexOf(b);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                if (idxA !== -1) return -1;
                if (idxB !== -1) return 1;
                return a.localeCompare(b);
            });
            const kelasAverages = kelasLabels.map(k => (kelasScores[k].sum / kelasScores[k].count).toFixed(1));

            const ctxKelas = document.getElementById('chartRataRataKelas').getContext('2d');
            if (chartInstanceKelas) chartInstanceKelas.destroy();
            chartInstanceKelas = new Chart(ctxKelas, {
                type: 'bar',
                data: {
                    labels: kelasLabels,
                    datasets: [{
                        label: 'Rata-rata Nilai',
                        data: kelasAverages,
                        backgroundColor: '#16a34a',
                        borderRadius: 8
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { min: 0, max: 100 } }
                }
            });

            const ctxPredikat = document.getElementById('chartPredikat').getContext('2d');
            if (chartInstancePredikat) chartInstancePredikat.destroy();
            chartInstancePredikat = new Chart(ctxPredikat, {
                type: 'doughnut',
                data: {
                    labels: ['Predikat A (Sangat Baik)', 'Predikat B (Baik)', 'Predikat C (Tuntas KKM)', 'Predikat D (Remidi)'],
                    datasets: [{
                        data: [predikatCounts.A, predikatCounts.B, predikatCounts.C, predikatCounts.D],
                        backgroundColor: ['#16a34a', '#2563eb', '#d97706', '#dc2626']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        }
