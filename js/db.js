/* ==========================================================================
   CMS Jant Personel Yönetim Sistemi - IndexedDB Logic
   ========================================================================== */

const DB_NAME = 'cms_jant_db';
const DB_VERSION = 3; // Departments store eklendi

let db;

/**
 * Veritabanını başlatır.
 */
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => {
            console.error("Database error: " + event.target.errorCode);
            reject(event.target.errorCode);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Personel Store
            if (!db.objectStoreNames.contains('personnel')) {
                db.createObjectStore('personnel', { keyPath: 'id' });
            }

            // Logs Store
            if (!db.objectStoreNames.contains('logs')) {
                db.createObjectStore('logs', { keyPath: 'id' });
            }

            // NEW: Leaves Store
            if (!db.objectStoreNames.contains('leaves')) {
                db.createObjectStore('leaves', { keyPath: 'id' });
            }

            // NEW: Bonuses Store
            if (!db.objectStoreNames.contains('bonuses')) {
                db.createObjectStore('bonuses', { keyPath: 'id' });
            }

            // NEW: Announcements Store
            if (!db.objectStoreNames.contains('announcements')) {
                db.createObjectStore('announcements', { keyPath: 'id' });
            }

            // NEW: Shifts Store
            if (!db.objectStoreNames.contains('shifts')) {
                db.createObjectStore('shifts', { keyPath: 'id' });
            }

            // NEW: Duties Store
            if (!db.objectStoreNames.contains('duties')) {
                db.createObjectStore('duties', { keyPath: 'id' });
            }

            // NEW: Departments Store
            if (!db.objectStoreNames.contains('departments')) {
                db.createObjectStore('departments', { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };
    });
}

/**
 * Veri ekler veya günceller.
 */
function putData(storeName, data) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.put(data);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Tüm verileri çeker.
 */
function getAllData(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readonly");
        const store = transaction.objectStore(storeName);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Veri siler.
 */
function deleteData(storeName, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

/**
 * Store'u tamamen temizler.
 */
function clearStore(storeName) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([storeName], "readwrite");
        const store = transaction.objectStore(storeName);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}
