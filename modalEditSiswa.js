import { ambilDokumenSiswaById, perbaruiNilaiSiswa } from "./siswaService.js";

export function buatPengelolaModalEdit({
  modalEl,
  formEl,
  inputDocIdEl,
  inputNilaiMidEl,
  inputNilaiAkhirEl,
  btnSimpanEl,
  onSetelahSimpan,
}) {
  function bukaModal(data) {
    inputDocIdEl.value = data.id;
    inputNilaiMidEl.value = data.nilaiMid ?? 0;
    inputNilaiAkhirEl.value = data.nilaiAkhir ?? 0;
    modalEl.classList.remove("hidden"); // Sesuaikan dengan cara tampil/sembunyi modal Anda
  }

  function tutupModal() {
    formEl.reset();
    inputDocIdEl.value = "";
    modalEl.classList.add("hidden");
  }

  async function bukaDariDocId(docId) {
    const siswa = await ambilDokumenSiswaById(docId);
    bukaModal(siswa);
  }

  formEl.addEventListener("submit", async (event) => {
    event.preventDefault();

    const docId = inputDocIdEl.value.trim();
    const nilaiMid = Number(inputNilaiMidEl.value);
    const nilaiAkhir = Number(inputNilaiAkhirEl.value);

    if (
      !docId ||
      Number.isNaN(nilaiMid) ||
      Number.isNaN(nilaiAkhir) ||
      nilaiMid < 0 ||
      nilaiMid > 100 ||
      nilaiAkhir < 0 ||
      nilaiAkhir > 100
    ) {
      alert("Pastikan nilai MID dan Nilai Akhir berupa angka 0–100.");
      return;
    }

    btnSimpanEl.disabled = true;
    const labelAsli = btnSimpanEl.textContent;
    btnSimpanEl.textContent = "Menyimpan...";

    try {
      await perbaruiNilaiSiswa(docId, { nilaiMid, nilaiAkhir });
      tutupModal();
      if (typeof onSetelahSimpan === "function") {
        await onSetelahSimpan();
      }
    } catch (err) {
      console.error("Gagal menyimpan perubahan:", err);
      alert("Gagal menyimpan nilai ke Firestore.");
    } finally {
      btnSimpanEl.disabled = false;
      btnSimpanEl.textContent = labelAsli;
    }
  });

  return { bukaDariDocId, tutupModal };
}