const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    tambahMenu: (data) => ipcRenderer.invoke('tambah-menu', data),
    getMenu: () => ipcRenderer.invoke('get-menu'),
    // TAMBAHAN BARU:
    transaksiBaru: (keranjang) => ipcRenderer.invoke('transaksi-baru', keranjang)
});