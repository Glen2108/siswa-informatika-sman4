export function pasangAksiEditTabel(tbodyEl, onKlikEditDocId) {
  tbodyEl.addEventListener("click", async (event) => {
    const btnEdit = event.target.closest(".btn-edit-siswa");
    if (!btnEdit) return;

    const docId = btnEdit.dataset.docId;
    if (!docId) {
      console.error("Atribut data-doc-id belum terpasang pada tombol edit.");
      return;
    }

    try {
      await onKlikEditDocId(docId);
    } catch (err) {
      console.error("Gagal membuka data siswa untuk diedit:", err);
      alert("Tidak dapat memuat data siswa untuk diedit.");
    }
  });
}