const storeName = "photos";

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("oikia-demo-photos", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      tx.onabort = () => reject(tx.error);
      const request = run(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(request.result);
    });
  } finally {
    db.close();
  }
}

export function readPhoto(id: string): Promise<Blob | undefined> {
  return transaction("readonly", (store) => store.get(id));
}

export function writePhotos(batch: Map<string, Blob>) {
  return transaction("readwrite", (store) => {
    batch.forEach((blob, id) => store.put(blob, id));
    return store.count();
  });
}

export async function removePhotos(ids: string[]) {
  const local = ids.filter((id) => id.startsWith("photo:"));
  if (!local.length) return;
  await transaction("readwrite", (store) => {
    local.forEach((id) => store.delete(id));
    return store.count();
  });
}

export async function preparePhoto(file: File): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))
    throw Error("Επίλεξε JPEG, PNG, WebP, AVIF ή συμβατή HEIC.");
  if (file.size > 20 * 1024 * 1024) throw Error("Το αρχείο ξεπερνά τα 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw Error("Δεν διαβάζεται η εικόνα. Δοκίμασε JPEG ή PNG.");
    });
    const scale = Math.min(
      1,
      1800 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Η επεξεργασία δεν είναι διαθέσιμη.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error("Αδυναμία συμπίεσης."))),
        "image/jpeg",
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
