// === VARIABEL GLOBAL ===
let keranjang = []; 

// === 1. NAVIGASI ===
function bukaHalaman(halaman) {
    const viewTransaksi = document.getElementById('halaman-transaksi');
    const viewTambah = document.getElementById('halaman-tambah');
    
    if (halaman === 'transaksi') {
        viewTransaksi.style.display = 'block';
        viewTambah.style.display = 'none';
        tampilkanMenu(); // Refresh menu biar stok update
    } else {
        viewTransaksi.style.display = 'none';
        viewTambah.style.display = 'block';
    }
}

// === 2. TAMPILKAN MENU ===
async function tampilkanMenu() {
    try {
        const menuGrid = document.querySelector('.menu-grid');
        const dataMenu = await window.api.getMenu();

        menuGrid.innerHTML = ''; 

        if (dataMenu.length === 0) {
            menuGrid.innerHTML = '<p>Belum ada menu.</p>';
            return;
        }

        dataMenu.forEach(menu => {
            let iconClass = 'fa-utensils'; 
            if (menu.kategori === 'Minuman') iconClass = 'fa-coffee';
            if (menu.kategori === 'Snack') iconClass = 'fa-cookie';

            const hargaRupiah = formatRupiah(menu.harga);

            // PERUBAHAN PENTING: Kita kirim menu.id juga ke fungsi tambah
            const kartuHTML = `
                <div class="card" onclick="tambahKeKeranjang(${menu.id}, '${menu.nama_menu}', ${menu.harga})">
                    <div class="icon-menu"><i class="fas ${iconClass}"></i></div>
                    <h3>${menu.nama_menu}</h3>
                    <p class="price">${hargaRupiah}</p>
                    <small>Stok: ${menu.stok}</small>
                </div>
            `;
            menuGrid.innerHTML += kartuHTML;
        });
    } catch (error) {
        console.error("Gagal load menu:", error);
    }
}

// === 3. LOGIKA KERANJANG ===
// Terima ID sekarang
window.tambahKeKeranjang = function(id, nama, harga) {
    const indexAda = keranjang.findIndex(item => item.id === id);

    if (indexAda !== -1) {
        keranjang[indexAda].qty += 1;
    } else {
        keranjang.push({
            id: id,      // Simpan ID buat update stok nanti
            nama: nama,
            harga: harga,
            qty: 1
        });
    }
    updateTampilanKeranjang();
};

function updateTampilanKeranjang() {
    const cartItemsDiv = document.querySelector('.cart-items');
    const totalSpan = document.querySelector('.total-row span:last-child');
    
    cartItemsDiv.innerHTML = ''; 
    let totalBayar = 0;

    if (keranjang.length === 0) {
        cartItemsDiv.innerHTML = '<p style="margin-top:50px;">Keranjang Kosong</p>';
    } else {
        keranjang.forEach((item, index) => {
            const subtotal = item.harga * item.qty;
            totalBayar += subtotal;

            cartItemsDiv.innerHTML += `
                <div style="display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid #eee; padding-bottom:5px;">
                    <div>
                        <b>${item.nama}</b><br>
                        <small>${item.qty} x ${formatRupiah(item.harga)}</small>
                    </div>
                    <div style="text-align:right;">
                        <b>${formatRupiah(subtotal)}</b><br>
                        <small style="color:red; cursor:pointer;" onclick="hapusItem(${index})">Hapus</small>
                    </div>
                </div>
            `;
        });
    }
    totalSpan.innerText = formatRupiah(totalBayar);
}

window.hapusItem = function(index) {
    keranjang.splice(index, 1); 
    updateTampilanKeranjang();
};

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
}

// === 4. EVENT LISTENER ===
document.addEventListener('DOMContentLoaded', () => {
    tampilkanMenu(); 

    // Tombol Simpan Menu Baru
    const btnSimpan = document.getElementById('tombolSimpan');
    if (btnSimpan) {
        btnSimpan.addEventListener('click', async () => {
            const dataMenu = {
                nama: document.getElementById('nama').value,
                harga: document.getElementById('harga').value,
                stok: document.getElementById('stok').value || 0,
                kategori: document.getElementById('kategori').value,
                gambar: 'default.png'
            };
            
            if(!dataMenu.nama || !dataMenu.harga) { alert("Isi nama & harga!"); return; }

            const respon = await window.api.tambahMenu(dataMenu);
            if (respon.success) {
                alert("Berhasil disimpan!");
                document.getElementById('nama').value = '';
                document.getElementById('harga').value = '';
                bukaHalaman('transaksi');
            } else {
                alert("Gagal: " + respon.message);
            }
        });
    }

    // --- LOGIKA BAYAR (YANG MENGURANGI STOK) ---
    const btnBayar = document.querySelector('.btn-bayar'); 
    if (btnBayar) {
        btnBayar.addEventListener('click', async () => {
            if (keranjang.length === 0) {
                alert("Keranjang kosong!");
                return;
            }

            // Hitung Total buat Laporan
            let total = 0;
            keranjang.forEach(item => total += (item.harga * item.qty));
            
            // Konfirmasi Bayar
            if(confirm(`Total Rp ${total}. Bayar sekarang?`)) {
                
                // PANGGIL BACKEND UNTUK UPDATE STOK
                const hasil = await window.api.transaksiBaru(keranjang);

                if (hasil.success) {
                    alert("Pembayaran Sukses! Stok telah berkurang.");
                    keranjang = []; // Kosongkan keranjang
                    updateTampilanKeranjang(); // Reset tampilan keranjang
                    tampilkanMenu(); 
                } else {
                    alert("Gagal Transaksi: " + hasil.message);
                }
            }
        });
    }
});