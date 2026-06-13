// ============================================================
//  js/services/api.js
//  Data Service — mengambil data dari dataBahanAjar.json
//  Tugas Praktik 3 STSI4209
// ============================================================

var ApiService = {
  /**
   * Mengambil seluruh data dari file JSON.
   * Mengembalikan Promise dengan objek data.
   */
  fetchData: function () {
    return fetch('/data/dataBahanAjar.json')
      .then(function (res) {
        if (!res.ok) throw new Error('Gagal memuat data: ' + res.status);
        return res.json();
      });
  }
};
