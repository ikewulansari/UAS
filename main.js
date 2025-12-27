const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const mysql = require('mysql2/promise');

// 1. Konfigurasi Database (Sesuaikan password jika ada)
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', 
    database: 'dbkasir'
};

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
           
            preload: path.join(__dirname, 'preload.js') 
        }
    });

    win.loadFile('index.html');
    
}

app.whenReady().then(() => {
    createWindow();

    // === HANDLER 1: TAMBAH MENU BARU ===
    ipcMain.handle('tambah-menu', async (event, data) => {
        let conn;
        try {
            conn = await mysql.createConnection(dbConfig);
            const sql = "INSERT INTO menu (nama_menu, harga, kategori, stok, gambar) VALUES (?, ?, ?, ?, ?)";
            const values = [data.nama, data.harga, data.kategori, data.stok, data.gambar];
            
            await conn.execute(sql, values);
            return { success: true, message: 'Berhasil menyimpan menu!' };
        } catch (err) {
            console.error("Gagal simpan:", err);
            return { success: false, message: 'Gagal: ' + err.message };
        } finally {
            if (conn) conn.end();
        }
    });

    // === HANDLER 2: AMBIL DAFTAR MENU ===
    ipcMain.handle('get-menu', async () => {
        let conn;
        try {
            conn = await mysql.createConnection(dbConfig);
            // Ambil data, urutkan dari yang terbaru
            const [rows] = await conn.execute("SELECT * FROM menu ORDER BY id DESC");
            return rows;
        } catch (err) {
            console.error("Gagal ambil data:", err);
            return [];
        } finally {
            if (conn) conn.end();
        }
    });

    // === HANDLER 3: TRANSAKSI & KURANGI STOK (BARU!) ===
    ipcMain.handle('transaksi-baru', async (event, keranjang) => {
        let conn;
        try {
            conn = await mysql.createConnection(dbConfig);
            
            // Loop setiap item di keranjang belanja
            for (const item of keranjang) {
                
                const sql = "UPDATE menu SET stok = stok - ? WHERE id = ?";
                await conn.execute(sql, [item.qty, item.id]);
            }

            return { success: true, message: 'Transaksi berhasil, stok telah dikurangi!' };
        } catch (err) {
            console.error("Gagal Transaksi:", err);
            return { success: false, message: 'Gagal update stok: ' + err.message };
        } finally {
            if (conn) conn.end();
        }
    });
});

// Tutup aplikasi saat semua jendela ditutup (Standar Electron)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});