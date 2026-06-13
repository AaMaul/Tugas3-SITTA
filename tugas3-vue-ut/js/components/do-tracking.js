// ============================================================
//  js/components/do-tracking.js
//  Komponen: <do-tracking>
//  Halaman Tracking DO — Cari (Enter/Esc), Detail, Add Progress
// ============================================================

Vue.component('do-tracking', {
  template: '#tpl-tracking',

  props: {
    tracking:      { type: Object, required: true },
    paket:         { type: Array,  required: true },
    pengirimanList:{ type: Array,  required: true }
  },

  data: function () {
    return {
      queryInput: '',   // nilai di input sementara mengetik
      queryAktif: '',   // query yang sudah di-submit (Enter)
      detailOpen: null, // noDO yang sedang dibuka

      // Add progress step
      progressInput: {},  // { [noDO]: string keterangan }

      // Notif
      notif: null, notifTimer: null,

      // Watcher log
      watcherLog: []
    };
  },

  computed: {
    // Semua DO sebagai array terurut terbaru
    doList: function () {
      var self = this;
      return Object.keys(this.tracking)
        .sort(function (a, b) { return b.localeCompare(a); })
        .map(function (k) { return Object.assign({ noDO: k }, self.tracking[k]); });
    },

    // Hasil filter pencarian (berdasarkan noDO atau NIM)
    doTampil: function () {
      var q = this.queryAktif.trim().toLowerCase();
      if (!q) return this.doList;
      return this.doList.filter(function (d) {
        return d.noDO.toLowerCase().includes(q) || d.nim.toLowerCase().includes(q);
      });
    }
  },

  watch: {
    // Watcher 1: Pantau perubahan jumlah DO
    doList: function (newVal, oldVal) {
      if (newVal.length !== oldVal.length) {
        this._log('doList', 'Jumlah DO berubah: ' + oldVal.length + ' → ' + newVal.length);
      }
    },

    // Watcher 2: Pantau perubahan query pencarian
    queryAktif: function (newVal) {
      this._log('queryAktif', 'Pencarian diubah: "' + (newVal || '(kosong)') + '"');
    }
  },

  methods: {
    // ── Pencarian ─────────────────────────────────────────
    // Enter = submit pencarian
    onSearchEnter: function () {
      this.queryAktif = this.queryInput.trim();
    },
    // Esc = clear pencarian
    onSearchEsc: function () {
      this.queryInput = '';
      this.queryAktif = '';
    },

    // ── Detail Toggle ─────────────────────────────────────
    toggleDetail: function (noDO) {
      this.detailOpen = this.detailOpen === noDO ? null : noDO;
      // Inisiasi input progress jika belum ada
      if (!this.progressInput[noDO]) {
        this.$set(this.progressInput, noDO, '');
      }
    },

    // ── Nama Helpers ──────────────────────────────────────
    namaPaket: function (kode) {
      var p = this.paket.find(function (x) { return x.kode === kode; });
      return p ? p.nama : kode;
    },
    namaJenis: function (kode) {
      var p = this.pengirimanList.find(function (x) { return x.kode === kode; });
      return p ? 'JNE ' + p.nama : kode;
    },
    isiPaket: function (kode) {
      var p = this.paket.find(function (x) { return x.kode === kode; });
      return p ? p.isi : [];
    },

    // ── Progress bar (%) ──────────────────────────────────
    progressPct: function (d) {
      return Math.min(Math.round((d.perjalanan.length / 6) * 100), 100);
    },

    // ── Badge status ──────────────────────────────────────
    statusKelas: function (status) {
      if (status === 'Terkirim')         return 'badge badge-success';
      if (status === 'Dalam Perjalanan') return 'badge badge-warning';
      if (status === 'Dikembalikan')     return 'badge badge-danger';
      return 'badge badge-info';
    },

    // ── Tambah Progress Step ──────────────────────────────
    tambahProgress: function (noDO) {
      var ket = (this.progressInput[noDO] || '').trim();
      if (!ket) return;

      var now = new Date();
      var pad = function (n) { return String(n).padStart(2, '0'); };
      var waktu = now.getFullYear() + '-' +
        pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' +
        pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

      this.$emit('add-progress', { noDO: noDO, waktu: waktu, keterangan: ket });
      this.$set(this.progressInput, noDO, '');
      this.tampilNotif('success', '✅ Progress perjalanan berhasil ditambahkan!');
    },

    // ── Notif ─────────────────────────────────────────────
    tampilNotif: function (tipe, pesan) {
      if (this.notifTimer) clearTimeout(this.notifTimer);
      this.notif = { tipe: tipe, pesan: pesan };
      var self = this;
      this.notifTimer = setTimeout(function () { self.notif = null; }, 3000);
    },

    // ── Watcher log ───────────────────────────────────────
    _log: function (nama, pesan) {
      this.watcherLog.unshift({ nama: nama, pesan: pesan, waktu: new Date().toLocaleTimeString('id-ID') });
      if (this.watcherLog.length > 6) this.watcherLog.pop();
    }
  }
});
