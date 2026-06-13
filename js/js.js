// ====== KONEKSI DATABASE ONLINE FIREBASE ======
// const firebaseConfig = {
  apiKey: "AIzaSyAsS-lZJzV4WvYpx1z0vUq8fX-vLq7w6Y",
  authDomain: "chilyalab.firebaseapp.com",
  databaseURL: "https://chilyalab-default-rtdb.firebaseio.com",
  projectId: "chilyalab",
  storageBucket: "chilyalab.firebasestorage.app",
  messagingSenderId: "1095362547182",
  appId: "1:1095362547182:web:9c97a5b3cf5bcf7a6b29f0"
};
};

// Import script Firebase SDK secara dinamis
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, push, set, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// Inisialisasi Aplikasi & Database Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let tempPatientData = {};

// ====== 1. SISTEM FORM REGISTRASI PASIEN (ONLINE) ======
window.validateStep1 = function() {
  const nama = document.getElementById("nama").value.trim();
  const nik = document.getElementById("nik").value.trim();
  const hp = document.getElementById("hp").value.trim();
  const jk = document.getElementById("jk").value;
  const alamat = document.getElementById("alamat").value.trim();

  if (!nama || !nik || !hp || !alamat) {
    alert("Mohon lengkapi seluruh formulir data pasien di Step 1!");
    return;
  }

  tempPatientData = { nama, nik, hp, jk, alamat };
  document.getElementById("step-1").classList.add("hidden");
  document.getElementById("step-2").classList.remove("hidden");
}

window.backToStep1 = function() {
  document.getElementById("step-2").classList.add("hidden");
  document.getElementById("step-1").classList.remove("hidden");
}

window.handleLayananChange = function() {
  const layanan = document.getElementById("layanan").value;
  document.getElementById("jalur-dokter").classList.toggle("hidden", layanan !== "dokter");
  document.getElementById("jalur-periksa").classList.toggle("hidden", layanan === "dokter");
}

window.savePendaftaran = function() {
  const layanan = document.getElementById("layanan").value;
  const now = new Date();
  
  const tahun = now.getFullYear();
  const bulan = String(now.getMonth() + 1).padStart(2, '0');
  const tanggalHariIni = String(now.getDate()).padStart(2, '0');
  const formatTanggal = `${tahun}-${bulan}-${tanggalHariIni}`;
  const formatBulan = `${tahun}-${bulan}`;

  // Ambil parameter pemeriksaan terpilih
  let params = [];
  if (layanan === "periksa") {
    const checkboxes = document.querySelectorAll("#jalur-periksa input[type='checkbox']:checked");
    checkboxes.forEach(cb => params.push(cb.value));
  }

  // Buat acak nomor antrian (Contoh: LAB-482 atau DOK-193)
  const kodeAntrian = layanan === "dokter" ? "DOK" : "LAB";
  const acakAngka = Math.floor(100 + Math.random() * 900);
  const nomorAntrian = `${kodeAntrian}-${acakAngka}`;

  const pasienBaru = {
    ...tempPatientData,
    layanan: layanan === "dokter" ? "Konsultasi Dokter" : "Pemeriksaan Lab Mandiri",
    dokter: layanan === "dokter" ? document.getElementById("dokter").value : "-",
    jadwal: layanan === "dokter" ? document.getElementById("jadwal").value : "-",
    parameter: params.length > 0 ? params.join(", ") : "-",
    nomorAntrian: nomorAntrian,
    tanggal: formatTanggal,
    bulan: formatBulan,
    waktuInput: now.toLocaleTimeString('id-ID')
  };

  // KIRIM DATA KE CLOUD FIREBASE DATABASE ONLINE
  const dbRef = ref(db, 'patients');
  const newPatientRef = push(dbRef);
  set(newPatientRef, pasienBaru).then(() => {
    // Simpan ID sementara di session browser lokal untuk halaman cetak tiket
    sessionStorage.setItem("latest_ticket", JSON.stringify(pasienBaru));
    location.href = "tiket.html";
  }).catch((error) => {
    alert("Gagal menyimpan data ke database online: " + error.message);
  });
}

// ====== 2. HALAMAN CETAK TIKET ANTRIAN ======
window.loadTiketPage = function() {
  const data = JSON.parse(sessionStorage.getItem("latest_ticket"));
  const box = document.getElementById("ticket-content");
  if (!data || !box) return;

  box.innerHTML = `
    <div style="text-align:center; margin-bottom:20px; border-bottom:2px dashed var(--border-color); padding-bottom:15px;">
        <h2 style="color:var(--primary-color)">🧬 Chilya Clinical Lab</h2>
        <p style="font-size:0.85rem; color:#64748b;">Bukti Registrasi Antrian Online</p>
    </div>
    <div style="text-align:center; margin-bottom:20px; background:var(--bg-light); padding:15px; border-radius:10px;">
        <span style="font-size:0.85rem; text-transform:uppercase; color:#64748b;">Nomor Antrian Anda</span>
        <h1 style="font-size:3.5rem; color:var(--primary-color); font-weight:800; margin:5px 0;">${data.nomorAntrian}</h1>
        <p style="font-size:0.9rem; font-weight:600; color:var(--secondary-color);">${data.layanan}</p>
    </div>
    <table style="width:100%; font-size:0.9rem; border-collapse:collapse;">
        <tr><td style="padding:6px 0; color:#64748b;">Nama Pasien</td><td style="text-align:right; font-weight:600;">${data.nama}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b;">NIK Pasien</td><td style="text-align:right; font-weight:600;">${data.nik}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b;">WhatsApp</td><td style="text-align:right; font-weight:600;">${data.hp}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b;">Dokter</td><td style="text-align:right; font-weight:600;">${data.dokter}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b;">Jadwal / Sesi</td><td style="text-align:right; font-weight:600;">${data.jadwal}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b; vertical-align:top;">Parameter Lab</td><td style="text-align:right; font-weight:600; max-width:200px; word-wrap:break-word;">${data.parameter}</td></tr>
        <tr><td style="padding:6px 0; color:#64748b;">Tanggal Daftar</td><td style="text-align:right; font-weight:600;">${data.tanggal} (${data.waktuInput})</td></tr>
    </table>
    <div style="text-align:center; margin-top:25px; font-size:0.75rem; color:#94a3b8; border-top:1px solid #e2e8f0; padding-top:10px;">
        Harap datang 15 menit sebelum sesi dimulai. Terima kasih.
    </div>
  `;
}

window.cetakTiketPDF = function() {
  window.print();
}

// ====== 3. OTENTIKASI LOGIN ADMIN ======
window.loginAdmin = function() {
  const u = document.getElementById("u").value;
  const p = document.getElementById("p").value;
  if (u === "admin" && p === "admin123") {
    location.href = "dashboard.html";
  } else {
    alert("Maaf, ID Log Admin atau Kata Sandi salah!");
  }
}

// ====== 4. PANEL DASHBOARD ADMIN REALTIME GLOBAL ======
let globalPatientsArray = [];

window.initDashboard = function() {
  const dbRef = ref(db, 'patients');
  
  // Baca data secara realtime dari Firebase Cloud
  onValue(dbRef, (snapshot) => {
    globalPatientsArray = [];
    const data = snapshot.val();
    if (data) {
      Object.keys(data).forEach(key => {
        globalPatientsArray.push(data[key]);
      });
    }
    calculateRealtimeStats();
    renderMasterTable(globalPatientsArray);
    
    // Set default value filter date & month ke hari ini
    const now = new Date();
    const tgl = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const bln = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    if(document.getElementById("filter-date-input")) document.getElementById("filter-date-input").value = tgl;
    if(document.getElementById("filter-month-input")) document.getElementById("filter-month-input").value = bln;
    
    renderRekapHarian();
    renderRekapBulanan();
  });
}

function calculateRealtimeStats() {
  const now = new Date();
  const tglHariIni = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const blnHariIni = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;

  let hariIni = 0, bulanIni = 0, dok = 0, lab = 0;

  globalPatientsArray.forEach(p => {
    if (p.tanggal === tglHariIni) hariIni++;
    if (p.bulan === blnHariIni) bulanIni++;
    if (p.layanan.includes("Dokter")) dok++;
    if (p.layanan.includes("Lab")) lab++;
  });

  if(document.getElementById("stat-hari-ini")) document.getElementById("stat-hari-ini").innerText = hariIni;
  if(document.getElementById("stat-bulan-ini")) document.getElementById("stat-bulan-ini").innerText = bulanIni;
  if(document.getElementById("stat-dok")) document.getElementById("stat-dok").innerText = dok;
  if(document.getElementById("stat-lab")) document.getElementById("stat-lab").innerText = lab;
}

window.switchAdminSection = function(section) {
  document.querySelectorAll(".admin-card").forEach(c => c.classList.add("hidden"));
  document.querySelectorAll(".btn-sidebar").forEach(b => b.classList.remove("active"));
  
  document.getElementById(`sec-${section}`).classList.remove("hidden");
  document.getElementById(`menu-${section}`).classList.add("active");
}

function renderMasterTable(dataArray) {
  const wrapper = document.getElementById("table-pasien-wrapper");
  if (!wrapper) return;
  if (dataArray.length === 0) {
    wrapper.innerHTML = "<p style='color:#64748b;'>Belum ada data pasien masuk di database cloud.</p>";
    return;
  }

  let html = `<table style='width:100%; border-collapse:collapse; margin-top:10px; font-size:0.9rem;'>
    <thead>
      <tr style='background:var(--primary-color); color:white;'>
        <th style='padding:12px; text-align:left;'>Antrian</th>
        <th style='padding:12px; text-align:left;'>Nama</th>
        <th style='padding:12px; text-align:left;'>NIK</th>
        <th style='padding:12px; text-align:left;'>Layanan</th>
        <th style='padding:12px; text-align:left;'>Tanggal</th>
      </tr>
    </thead><tbody>`;

  dataArray.forEach((p, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    html += `<tr style='background:${bg}; border-bottom:1px solid #e2e8f0;'>
      <td style='padding:12px; font-weight:700; color:var(--primary-color);'>${p.nomorAntrian}</td>
      <td style='padding:12px; font-weight:600;'>${p.nama}</td>
      <td style='padding:12px;'>${p.nik}</td>
      <td style='padding:12px;'><span style='font-size:0.8rem; background:#e0f2fe; color:#0369a1; padding:4px 8px; border-radius:12px; font-weight:600;'>${p.layanan}</span></td>
      <td style='padding:12px;'>${p.tanggal}</td>
    </tr>`;
  });
  html += "</tbody></table>";
  wrapper.innerHTML = html;
}

window.searchPasienTable = function() {
  const query = document.getElementById("search-pasien").value.toLowerCase();
  const filtered = globalPatientsArray.filter(p => p.nama.toLowerCase().includes(query) || p.nik.includes(query));
  renderMasterTable(filtered);
}

window.renderRekapHarian = function() {
  const target = document.getElementById("filter-date-input").value;
  const filtered = globalPatientsArray.filter(p => p.tanggal === target);
  renderSubTable("rekap-harian-wrapper", filtered);
}

window.renderRekapBulanan = function() {
  const target = document.getElementById("filter-month-input").value;
  const filtered = globalPatientsArray.filter(p => p.bulan === target);
  renderSubTable("rekap-bulanan-wrapper", filtered);
}

function renderSubTable(elementId, filteredData) {
  const wrapper = document.getElementById(elementId);
  if (!wrapper) return;
  if(filteredData.length === 0) {
    wrapper.innerHTML = "<p style='color:#64748b; margin-top:10px;'>Tidak ada data transaksi pada periode ini.</p>";
    return;
  }
  let html = `<table style='width:100%; border-collapse:collapse; margin-top:15px; font-size:0.85rem;'>
    <thead><tr style='background:#475569; color:white;'><th style='padding:10px; text-align:left;'>No Antrian</th><th style='padding:10px; text-align:left;'>Nama</th><th style='padding:10px; text-align:left;'>Layanan / Dokter</th><th style='padding:10px; text-align:left;'>Parameter Tes</th></tr></thead><tbody>`;
  filteredData.forEach((p, idx) => {
    html += `<tr style='border-bottom:1px solid #e2e8f0; background:${idx%2===0?'#fff':'#f8fafc'}'>
      <td style='padding:10px; font-weight:700; color:var(--secondary-color);'>${p.nomorAntrian}</td>
      <td style='padding:10px; font-weight:600;'>${p.nama}</td>
      <td style='padding:10px;'>${p.layanan} <br><small style='color:#64748b;'>${p.dokter}</small></td>
      <td style='padding:10px; color:#334155;'>${p.parameter}</td>
    </tr>`;
  });
  html += "</tbody></table>";
  wrapper.innerHTML = html;
}

// ====== 5. EKSPOR DATA KE FILE EXCEL / CSV ======
function generateCSVString(dataArray) {
  let csv = "Nomor Antrian,Nama Pasien,NIK,WhatsApp,Jenis Kelamin,Alamat,Jenis Layanan,Dokter Spesialis,Jadwal Sesi,Parameter Uji Lab,Tanggal Registrasi,Jam Masuk\n";
  dataArray.forEach(p => {
    csv += `"${p.nomorAntrian}","${p.nama}","${p.nik}","${p.hp}","${p.jk}","${p.alamat.replace(/\n/g, ' ')}","${p.layanan}","${p.dokter}","${p.jadwal}","${p.parameter}","${p.tanggal}","${p.waktuInput}"\n`;
  });
  return csv;
}

function downloadCSVFile(csvContent, filename) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

window.csvExportGlobal = function() {
  if (globalPatientsArray.length === 0) return alert("Gagal Ekspor: Database rekap data pasien masih kosong!");
  downloadCSVFile(generateCSVString(globalPatientsArray), "Rekap_Total_Pasien_ChilyaLab.csv");
}

window.exportCSVHarian = function() {
  const targetDate = document.getElementById("filter-date-input").value;
  const filtered = globalPatientsArray.filter(p => p.tanggal === targetDate);
  if (filtered.length === 0) return alert("Tidak ada rekap data pasien pada tanggal yang dipilih!");
  downloadCSVFile(generateCSVString(filtered), `Rekap_Harian_${targetDate}.csv`);
}

window.exportCSVBulanan = function() {
  const targetMonth = document.getElementById("filter-month-input").value;
  const filtered = globalPatientsArray.filter(p => p.bulan === targetMonth);
  if (filtered.length === 0) return alert("Tidak ada rekap data pasien pada bulan yang dipilih!");
  downloadCSVFile(generateCSVString(filtered), `Rekap_Bulanan_${targetMonth}.csv`);
}