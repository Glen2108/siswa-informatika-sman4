import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase.js";

const KOLEKSI_SISWA = "siswa"; // Sesuaikan dengan nama koleksi di Firestore Anda

export async function ambilDokumenSiswaById(docId) {
  if (!docId) {
    throw new Error("ID dokumen siswa tidak valid.");
  }

  const snap = await getDoc(doc(db, KOLEKSI_SISWA, docId));
  if (!snap.exists()) {
    throw new Error("Data siswa tidak ditemukan di Firestore.");
  }

  return { id: snap.id, ...snap.data() };
}

export async function perbaruiNilaiSiswa(docId, dataUpdate) {
  if (!docId) {
    throw new Error("ID dokumen siswa tidak valid.");
  }

  await updateDoc(doc(db, KOLEKSI_SISWA, docId), {
    ...dataUpdate,
    diperbaruiPada: serverTimestamp(),
  });
}