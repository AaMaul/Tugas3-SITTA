// ============================================================
//  js/components/stock-table.js
//  Komponen: <ba-stock-table>
//  Halaman Stok Bahan Ajar — CRUD, Filter, Sort, Tooltip
// ============================================================

Vue.component('ba-stock-table', {
  template: '#tpl-stock',

  props: {
    stok:        { type: Array,  required: true },
    upbjjList:   { type: Array,  required: true },
    kategoriList:{ type: Array,  required: true }
  },

  data: function () {
    return {
      // ── Filter & Sort ──────────────────────────────────
      filterUpbjj:    '',
      filterKategori: '',
      filterReorder:  false,
      sortKey:        '',
      sortAsc:        true,

      // ── Tooltip ────────────────────────────────────────
      tooltipKode: null,   // kode item yang sedang di-hover

      // ── Modal Tambah ───────────────────────────────────
      showTambah: false,
      formBaru: { kode:'', judul:'', kategori:'', upbjj:'', lokasiRak:'', harga:'', qty:'', safety:'', catatanHTML:'' },
      errBaru: {},

      // ── Modal Edit ─────────────────────────────────────
      showEdit:  false,
      editIndex: null,
      formEdit:  {},
      errEdit:   {},

      // ── Modal Hapus ────────────────────────────────────
      showHapus:   false,
      hapusTarget: null,   // { kode, judul }

      // ── Notifikasi ─────────────────────────────────────
      notif:      null,
      notifTimer: null,

      // ── Watcher log ────────────────────────────────────
      watcherLog: []
    };
  },

  // ── COMPUTED ────────────────────────────────────────────
  computed: {
    // Dependent options: kategori berdasarkan UPBJJ terpilih
    kategoriTersedia: function () {
      if (!this.filterUpbjj) return [];
      var self = this;
      var set = {};
      this.stok.forEach(function (s) {
        if (s.upbjj === self.filterUpbjj) set[s.kategori] = true;
      });
      return Object.keys(set);
    },

    // Stok yang sudah difilter & disort — CACHED (computed)
    stokTampil: function () {
      var list = this.stok.slice();

      if (this.filterUpbjj)
        list = list.filter(function (s) { return s.upbjj === this.filterUpbjj; }, this);

      if (this.filterUpbjj && this.filterKategori)
        list = list.filter(function (s) { return s.kategori === this.filterKategori; }, this);

      if (this.filterReorder)
        list = list.filter(function (s) { return s.qty < s.safety || s.qty === 0; });

      var key = this.sortKey;
      var asc = this.sortAsc;
      if (key) {
        list.sort(function (a, b) {
          var va = a[key], vb = b[key];
          if (typeof va === 'string') return asc ? va.localeCompare(vb) : vb.localeCompare(va);
          return asc ? va - vb : vb - va;
        });
      }
      return list;
    },

    totalStok:    function () { return this.stok.length; },
    totalAman:    function () { return this.stok.filter(function(s){ return s.qty >= s.safety && s.qty > 0; }).length; },
    totalMenipis: function () { return this.stok.filter(function(s){ return s.qty < s.safety && s.qty > 0; }).length; },
    totalKosong:  function () { return this.stok.filter(function(s){ return s.qty === 0; }).length; },
    totalReorder: function () { return this.stok.filter(function(s){ return s.qty < s.safety || s.qty === 0; }).length; }
  },

  // ── WATCHERS ────────────────────────────────────────────
  watch: {
    // Watcher 1: Reset kategori saat UPBJJ berubah
    filterUpbjj: function (newVal, oldVal) {
      this.filterKategori = '';
      var msg = newVal
        ? 'Filter UPBJJ: "' + (oldVal||'Semua') + '" → "' + newVal + '". Kategori direset.'
        : 'Filter UPBJJ direset ke Semua.';
      this._log('filterUpbjj', msg);
    },

    // Watcher 2: Pantau perubahan totalReorder (notif jika bertambah)
    totalReorder: function (newVal, oldVal) {
      if (newVal !== oldVal) {
        this._log('totalReorder', 'Reorder berubah: ' + oldVal + ' → ' + newVal + ' item.');
        if (newVal > oldVal)
          this.tampilNotif('warning', '⚠️ Ada ' + newVal + ' item yang perlu direorder!');
      }
    },

    // Watcher 3: Deep watch stok (pantau semua perubahan data)
    stok: {
      deep: true,
      handler: function (newVal) {
        this._log('stok', 'Data stok diperbarui. Total: ' + newVal.length + ' item.');
      }
    }
  },

  // ── METHODS ─────────────────────────────────────────────
  methods: {
    // ── Status helper ─────────────────────────────────────
    getStatus: function (item) {
      if (item.qty === 0)         return 'kosong';
      if (item.qty < item.safety) return 'menipis';
      return 'aman';
    },

    // ── Sort ──────────────────────────────────────────────
    setSort: function (key) {
      if (this.sortKey === key) this.sortAsc = !this.sortAsc;
      else { this.sortKey = key; this.sortAsc = true; }
    },
    sortIcon: function (key) {
      if (this.sortKey !== key) return '↕';
      return this.sortAsc ? '↑' : '↓';
    },

    // ── Reset filter ──────────────────────────────────────
    resetFilter: function () {
      this.filterUpbjj = ''; this.filterKategori = '';
      this.filterReorder = false; this.sortKey = ''; this.sortAsc = true;
    },

    // ── Tooltip ───────────────────────────────────────────
    showTooltip: function (kode) { this.tooltipKode = kode; },
    hideTooltip: function ()     { this.tooltipKode = null; },

    // ── Modal Tambah ──────────────────────────────────────
    bukaTambah: function () {
      this.formBaru = { kode:'', judul:'', kategori:'', upbjj:'', lokasiRak:'', harga:'', qty:'', safety:'', catatanHTML:'' };
      this.errBaru = {}; this.showTambah = true;
    },
    tutupTambah: function () { this.showTambah = false; },

    validasiBaru: function () {
      var e = {}, f = this.formBaru, self = this;
      if (!f.kode.trim())   e.kode = 'Kode MK wajib diisi.';
      else if (this.stok.some(function(s){ return s.kode === f.kode.trim(); }))
        e.kode = 'Kode MK sudah ada!';
      if (!f.judul.trim())    e.judul    = 'Judul wajib diisi.';
      if (!f.kategori)        e.kategori = 'Pilih kategori.';
      if (!f.upbjj)           e.upbjj    = 'Pilih UT-Daerah.';
      if (!f.lokasiRak.trim()) e.lokasiRak = 'Lokasi rak wajib.';
      if (!f.harga || isNaN(Number(f.harga)) || Number(f.harga) <= 0) e.harga = 'Harga harus angka positif.';
      if (f.qty === '' || isNaN(Number(f.qty)) || Number(f.qty) < 0)  e.qty   = 'Qty harus ≥ 0.';
      if (f.safety === '' || isNaN(Number(f.safety)) || Number(f.safety) < 0) e.safety = 'Safety harus ≥ 0.';
      this.errBaru = e;
      return Object.keys(e).length === 0;
    },

    simpanBaru: function () {
      if (!this.validasiBaru()) return;
      var f = this.formBaru;
      var newStok = this.stok.slice();
      newStok.push({
        kode: f.kode.trim(), judul: f.judul.trim(),
        kategori: f.kategori, upbjj: f.upbjj,
        lokasiRak: f.lokasiRak.trim(),
        harga: Number(f.harga), qty: Number(f.qty),
        safety: Number(f.safety), catatanHTML: f.catatanHTML.trim()
      });
      this.$emit('update', newStok);
      this.tutupTambah();
      this.tampilNotif('success', '✅ "' + f.judul + '" berhasil ditambahkan!');
    },

    // ── Modal Edit ────────────────────────────────────────
    bukaEdit: function (item) {
      this.editIndex = this.stok.indexOf(item);
      this.formEdit  = Object.assign({}, item);
      this.errEdit   = {}; this.showEdit = true;
    },
    tutupEdit: function () { this.showEdit = false; },

    validasiEdit: function () {
      var e = {}, f = this.formEdit;
      if (!f.judul.trim())    e.judul    = 'Judul wajib diisi.';
      if (!f.kategori)        e.kategori = 'Pilih kategori.';
      if (!f.upbjj)           e.upbjj    = 'Pilih UT-Daerah.';
      if (!f.lokasiRak.trim()) e.lokasiRak = 'Lokasi rak wajib.';
      if (!f.harga || isNaN(Number(f.harga)) || Number(f.harga) <= 0) e.harga = 'Harga harus angka positif.';
      if (f.qty === '' || isNaN(Number(f.qty)) || Number(f.qty) < 0)  e.qty   = 'Qty harus ≥ 0.';
      if (f.safety === '' || isNaN(Number(f.safety)) || Number(f.safety) < 0) e.safety = 'Safety harus ≥ 0.';
      this.errEdit = e;
      return Object.keys(e).length === 0;
    },

    simpanEdit: function () {
      if (!this.validasiEdit()) return;
      var f = this.formEdit;
      var newStok = this.stok.slice();
      newStok.splice(this.editIndex, 1, Object.assign({}, f, {
        harga: Number(f.harga), qty: Number(f.qty), safety: Number(f.safety)
      }));
      this.$emit('update', newStok);
      this.tutupEdit();
      this.tampilNotif('success', '✅ Data "' + f.judul + '" berhasil diperbarui!');
    },

    // ── Modal Hapus ───────────────────────────────────────
    bukaHapus: function (item) {
      this.hapusTarget = { kode: item.kode, judul: item.judul };
      this.showHapus = true;
    },
    tutupHapus: function () { this.showHapus = false; this.hapusTarget = null; },

    konfirmasiHapus: function () {
      var kode = this.hapusTarget.kode;
      var judul = this.hapusTarget.judul;
      var newStok = this.stok.filter(function (s) { return s.kode !== kode; });
      this.$emit('update', newStok);
      this.tutupHapus();
      this.tampilNotif('success', '🗑️ "' + judul + '" berhasil dihapus.');
    },

    // ── Notifikasi ────────────────────────────────────────
    tampilNotif: function (tipe, pesan) {
      if (this.notifTimer) clearTimeout(this.notifTimer);
      this.notif = { tipe: tipe, pesan: pesan };
      var self = this;
      this.notifTimer = setTimeout(function () { self.notif = null; }, 3500);
    },
    tutupNotif: function () { this.notif = null; },

    // ── Watcher log ───────────────────────────────────────
    _log: function (nama, pesan) {
      this.watcherLog.unshift({ nama: nama, pesan: pesan, waktu: new Date().toLocaleTimeString('id-ID') });
      if (this.watcherLog.length > 8) this.watcherLog.pop();
    }
  }
});
