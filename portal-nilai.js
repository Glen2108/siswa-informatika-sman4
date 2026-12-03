/* ===================================================================
   PORTAL CEK NILAI SISWA & COUNTDOWN TIMER MODULE
   =================================================================== */

/* ===================================================================
           4. PORTAL CEK NILAI SISWA
           =================================================================== */
        function setupAutocomplete() {
            const input = document.getElementById('searchNama');
            const list = document.getElementById('autocompleteList');
            const kelasSelect = document.getElementById('searchKelas');

            input.addEventListener('input', () => {
                const query = input.value.trim().toLowerCase();
                const selectedKelas = kelasSelect.value;
                list.innerHTML = '';

                if (query.length < 1) {
                    list.classList.add('hidden');
                    return;
                }

                const matches = studentsData.filter(s => {
                    const matchNama = s.nama.toLowerCase().includes(query);
                    const matchKelas = selectedKelas ? s.kelas === selectedKelas : true;
                    return matchNama && matchKelas;
                });

                if (matches.length === 0) {
                    list.classList.add('hidden');
                    return;
                }

                matches.forEach(s => {
                    const item = document.createElement('div');
                    item.className = 'px-4 py-2.5 hover:bg-emerald-50 cursor-pointer flex justify-between items-center text-xs';
                    item.innerHTML = `
                        <div>
                            <span class="font-bold text-slate-800">${escapeHTML(s.nama)}</span>
                            <span class="text-slate-400 text-[10px] block">NIS: ${escapeHTML(s.nis)}</span>
                        </div>
                        <span class="px-2 py-0.5 bg-slate-100 text-slate-600 rounded font-semibold text-[10px]">${escapeHTML(s.kelas)}</span>
                    `;
                    item.onclick = () => {
                        input.value = s.nama;
                        kelasSelect.value = s.kelas;
                        list.classList.add('hidden');
                        displayStudentResult(s);
                    };
                    list.appendChild(item);
                });

                list.classList.remove('hidden');
            });

            document.addEventListener('click', (e) => {
                if (!input.contains(e.target) && !list.contains(e.target)) {
                    list.classList.add('hidden');
                }
            });
        }

        function handleSearch(e) {
            e.preventDefault();
            const kelas = document.getElementById('searchKelas').value;
            const namaQuery = document.getElementById('searchNama').value.trim().toLowerCase();

            if (!namaQuery) {
                showToast("Silakan ketik nama siswa terlebih dahulu", "warning");
                return;
            }

            const found = studentsData.find(s => {
                const matchNama = s.nama.toLowerCase() === namaQuery || s.nama.toLowerCase().includes(namaQuery);
                const matchKelas = kelas ? s.kelas === kelas : true;
                return matchNama && matchKelas;
            });

            if (found) {
                displayStudentResult(found);
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Data Tidak Ditemukan',
                    text: 'Pastikan Nama Lengkap dan Kelas (X-2, XI-2, atau XII-5) sudah sesuai.',
                    confirmButtonColor: '#16a34a'
                });
            }
        }

        function displayStudentResult(student) {
            if (appSettings.releaseStatus === "LOCKED") {
                Swal.fire({
                    icon: 'lock',
                    title: 'Pengumuman Dikunci',
                    text: 'Portal pengumuman nilai sedang dikunci oleh guru mata pelajaran.',
                    confirmButtonColor: '#d97706'
                });
                return;
            } else if (appSettings.releaseStatus === "SCHEDULED") {
                const targetTime = new Date(appSettings.scheduledDateTime).getTime();
                if (Date.now() < targetTime) {
                    showToast("Pengumuman belum dibuka! Harap tunggu hitung mundur selesai.", "warning");
                    return;
                }
            }

            const kkm = getKKMByClass(student.kelas);
            document.getElementById('resNama').innerText = student.nama;
            document.getElementById('resNis').innerText = student.nis;
            document.getElementById('resKelas').innerText = student.kelas;
            document.getElementById('resKkmLabel').innerText = `(KKM: ${kkm})`;
            const catatanTeks = student.catatanGuru || 'Tingkatkan terus prestasi belajarmu!';
            document.getElementById('resCatatan').innerText = `"${catatanTeks}"`;
            const bioCatatan = document.getElementById('resCatatanBiodata');
            if (bioCatatan) bioCatatan.innerText = catatanTeks;

            const finalScore = getStudentActiveScore(student);
            const container = document.getElementById('breakdownContainer');

            if (appSettings.mode === "MID") {
                document.getElementById('transcriptSubtitle').innerText = "Mode Assessment: MID SEMESTER (NILAI MURNI)";
                container.innerHTML = `
                    <table class="w-full text-xs">
                        <thead class="bg-slate-100 font-bold text-slate-700 uppercase">
                            <tr>
                                <th class="p-3 text-left">Komponen Assessment</th>
                                <th class="p-3 text-center">Bobot</th>
                                <th class="p-3 text-center">Nilai Murni</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-200">
                            <tr>
                                <td class="p-3 font-semibold text-slate-800">Ujian Murni MID Semester</td>
                                <td class="p-3 text-center font-semibold text-slate-500">100%</td>
                                <td class="p-3 text-center font-bold text-emerald-600 text-sm">${escapeHTML(finalScore)}</td>
                            </tr>
                        </tbody>
                    </table>
                `;
            } else {
                const nTugas = Number(student.tugas) || 0;
                const nKuis = Number(student.kuis) || 0;
                const nCatatan = Number(student.catatan) || 0;
                const nPraktek = Number(student.praktek) || 0;
                const nUjian = Number(student.ujianAkhir) || 0;

                document.getElementById('transcriptSubtitle').innerText = "Mode Assessment: AKHIR SEMESTER (KOMPOSIT TUGAS, KUIS, PRAKTEK, UJIAN)";
                container.innerHTML = `
                    <table class="w-full text-xs">
                        <thead class="bg-slate-100 font-bold text-slate-700 uppercase">
                            <tr>
                                <th class="p-3 text-left">Komponen Penilaian</th>
                                <th class="p-3 text-center">Bobot</th>
                                <th class="p-3 text-center">Nilai Siswa</th>
                                <th class="p-3 text-center">Kontribusi Skor</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-200">
                            <tr><td class="p-2.5 font-semibold">Tugas Terstruktur</td><td class="p-2.5 text-center text-slate-500">20%</td><td class="p-2.5 text-center font-bold">${nTugas}</td><td class="p-2.5 text-center font-semibold text-slate-600">${(nTugas * 0.20).toFixed(1)}</td></tr>
                            <tr><td class="p-2.5 font-semibold">Kuis &amp; Harian</td><td class="p-2.5 text-center text-slate-500">15%</td><td class="p-2.5 text-center font-bold">${nKuis}</td><td class="p-2.5 text-center font-semibold text-slate-600">${(nKuis * 0.15).toFixed(1)}</td></tr>
                            <tr><td class="p-2.5 font-semibold">Catatan &amp; Keaktifan</td><td class="p-2.5 text-center text-slate-500">10%</td><td class="p-2.5 text-center font-bold">${nCatatan}</td><td class="p-2.5 text-center font-semibold text-slate-600">${(nCatatan * 0.10).toFixed(1)}</td></tr>
                            <tr><td class="p-2.5 font-semibold">Praktikum Laboratorium</td><td class="p-2.5 text-center text-slate-500">30%</td><td class="p-2.5 text-center font-bold">${nPraktek}</td><td class="p-2.5 text-center font-semibold text-slate-600">${(nPraktek * 0.30).toFixed(1)}</td></tr>
                            <tr><td class="p-2.5 font-semibold">Ujian Akhir Semester</td><td class="p-2.5 text-center text-slate-500">25%</td><td class="p-2.5 text-center font-bold">${nUjian}</td><td class="p-2.5 text-center font-semibold text-slate-600">${(nUjian * 0.25).toFixed(1)}</td></tr>
                        </tbody>
                    </table>
                `;
            }

            document.getElementById('resNilaiAkhir').innerText = finalScore;

            const predikatInfo = getPredicateInfo(finalScore, kkm);
            document.getElementById('resPredikat').innerText = predikatInfo.code;
            document.getElementById('resPredikatKet').innerText = predikatInfo.desc;

            const isTuntas = finalScore >= kkm;
            const statusBox = document.getElementById('resStatusBox');
            const statusText = document.getElementById('resStatusText');
            const statusSub = document.getElementById('resStatusSub');

            if (isTuntas) {
                statusBox.className = "bg-emerald-50 border-emerald-300 text-emerald-800 rounded-xl p-4 text-center flex flex-col justify-center border-2";
                statusText.innerText = "TUNTAS";
                statusSub.innerText = `Memenuhi KKM kelas ${student.kelas} (${kkm})`;

                if (typeof confetti === 'function') {
                    confetti({
                        particleCount: 80,
                        spread: 70,
                        origin: { y: 0.6 }
                    });
                }
            } else {
                statusBox.className = "bg-rose-50 border-rose-300 text-rose-800 rounded-xl p-4 text-center flex flex-col justify-center border-2";
                statusText.innerText = "BELUM TUNTAS";
                statusSub.innerText = `Di bawah KKM kelas ${student.kelas} (${kkm}) • Wajib Remidi`;
            }

            generateQRCode(`VERIFIED_SMAN4_MANADO_${student.nis}_${student.nama}_KELAS:${student.kelas}_KKM:${kkm}_MODE:${appSettings.mode}_SKOR:${finalScore}`);

            document.getElementById('emptySearchState').classList.add('hidden');
            document.getElementById('resultCard').classList.remove('hidden');
            document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth' });
        }

        function resetSearch() {
            document.getElementById('searchNama').value = '';
            document.getElementById('resultCard').classList.add('hidden');
            document.getElementById('emptySearchState').classList.remove('hidden');
        }

        function generateQRCode(text) {
            const qrContainer = document.getElementById('qrcode');
            qrContainer.innerHTML = '';
            new QRCode(qrContainer, {
                text,
                width: 72,
                height: 72,
                colorDark: "#0f172a",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.M
            });
        }

        /* ===================================================================

/* ===================================================================
           5. COUNTDOWN TIMER
           =================================================================== */
        function setupCountdownTimer() {
            if (countdownTimerId) clearInterval(countdownTimerId);

            const banner = document.getElementById('releaseStatusBanner');
            const lockedCard = document.getElementById('statusLockedCard');
            const scheduledCard = document.getElementById('statusScheduledCard');
            const searchSection = document.getElementById('searchSection');

            if (appSettings.releaseStatus === "OPEN") {
                banner.classList.add('hidden');
                searchSection.classList.remove('opacity-50', 'pointer-events-none');
                return;
            }

            banner.classList.remove('hidden');

            if (appSettings.releaseStatus === "LOCKED") {
                lockedCard.classList.remove('hidden');
                scheduledCard.classList.add('hidden');
                searchSection.classList.add('opacity-50', 'pointer-events-none');
                return;
            }

            lockedCard.classList.add('hidden');
            scheduledCard.classList.remove('hidden');
            searchSection.classList.add('opacity-50', 'pointer-events-none');

            const targetTime = new Date(appSettings.scheduledDateTime).getTime();
            document.getElementById('scheduledTimeText').innerText = `Waktu Rilis: ${new Date(appSettings.scheduledDateTime).toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}`;

            function updateTimer() {
                const diff = targetTime - Date.now();
                if (diff <= 0) {
                    clearInterval(countdownTimerId);
                    appSettings.releaseStatus = "OPEN";
                    saveToLocalStorage();
                    setupCountdownTimer();
                    showToast("Pengumuman telah resmi dibuka!", "success");
                    return;
                }

                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                document.getElementById('cdDays').innerText = String(days).padStart(2, '0');
                document.getElementById('cdHours').innerText = String(hours).padStart(2, '0');
                document.getElementById('cdMinutes').innerText = String(minutes).padStart(2, '0');
                document.getElementById('cdSeconds').innerText = String(seconds).padStart(2, '0');
            }

            updateTimer();
            countdownTimerId = setInterval(updateTimer, 1000);
        }

        /* ===================================================================
