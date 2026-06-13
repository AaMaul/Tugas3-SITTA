// ============================================================
//  js/components/order-form.js
//  Komponen: <order-form>
//  Form Pembuatan Delivery Order Baru
// ============================================================

Vue.component('order-form', {
  template: '#tpl-order',

  props: {
    paket:         { type: Array,  required: true },
    pengirimanList:{ type: Array,  required: true },
    tracking:      { type: Object, required: true }   // untuk generate noDO
  },

  data: function () {
    return {
      form: {
        nim:             '',
        nama:            '',
        jenisPengiriman: '',
        paketKode:       '',
        tanggalKirim:    new Date().toISOString().split('T')[0]
      },
      errors: {},
      submitted: false,

      // Watcher log
      watcherLog: []
    };
  },

  computed: {
    // Auto-generate nomor DO
    nomorDOBaru: function () {
      var tahun = new Date().getFullYear();
      var existing = Object.keys(this.tracking)
        .filter(function (k) { return k.startsWith('DO' + tahun + '-'); })
        .map(function (k) { return parseInt(k.split('-')[1]) || 0; });
      var max = existing.length ? Math.max.apply(null, existing) : 0;
      return 'DO' + tahun + '-' + String(max + 1).padStart(4, '0');
    },

    // Total harga dari paket terpilih
    totalHarga: function () {
      if (!this.form.paketKode) return 0;
      var p = this.paket.find(function (x) { return x.kode === this.form.paketKode; }, this);
      return p ? p.harga : 0;
    },

    // Detail paket yang dipilih (untuk preview isi paket)
    paketDipilih: function () {
      if (!this.form.paketKode) return null;
      return this.paket.find(function (x) { return x.kode === this.form.paketKode; }, this) || null;
    }
  },

  watch: {
    // Watcher 1: Pantau perubahan paket yang dipilih
    'form.paketKode': function (newVal, oldVal) {
      var msg = newVal
        ? 'Paket berubah dari "' + (oldVal || '-') + '" → "' + newVal + '". Detail ditampilkan.'
        : 'Pilihan paket dikosongkan.';
      this._log('form.paketKode', msg);
    },

    // Watcher 2: Reset error saat form diisi ulang
    'form.nim': function () {
      if (this.errors.nim) this.$delete(this.errors, 'nim');
    },
    'form.nama': function () {
      if (this.errors.nama) this.$delete(this.errors, 'nama');
    }
  },

  methods: {
    // ── Validasi ──────────────────────────────────────────
    validasi: function () {
      var e = {}, f = this.form;
      if (!f.nim.trim())                   e.nim = 'NIM wajib diisi.';
      else if (!/^\d{9}$/.test(f.nim.trim())) e.nim = 'NIM harus 9 digit angka.';
      if (!f.nama.trim())                  e.nama = 'Nama wajib diisi.';
      if (!f.jenisPengiriman)              e.jenisPengiriman = 'Pilih jenis pengiriman.';
      if (!f.paketKode)                    e.paketKode = 'Pilih paket bahan ajar.';
      if (!f.tanggalKirim)                 e.tanggalKirim = 'Tanggal kirim wajib.';
      this.errors = e;
      return Object.keys(e).length === 0;
    },

    // ── Submit form ───────────────────────────────────────
    submit: function () {
      if (!this.validasi()) return;

      var f = this.form;
      var noDO = this.nomorDOBaru;
      var now  = new Date();
      var pad  = function (n) { return String(n).padStart(2, '0'); };
      var waktu = now.getFullYear() + '-' +
        pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' +
        pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());

      var entry = {};
      entry[noDO] = {
        nim:             f.nim.trim(),
        nama:            f.nama.trim(),
        status:          'Dalam Perjalanan',
        ekspedisi:       'JNE',
        jenisPengiriman: f.jenisPengiriman,
        tanggalKirim:    f.tanggalKirim,
        paket:           f.paketKode,
        total:           this.totalHarga,
        perjalanan: [
          { waktu: waktu, keterangan: 'Penerimaan DO ' + noDO + ' di Loket' }
        ]
      };

      this.$emit('created', entry);

      // Reset form
      this.form = {
        nim: '', nama: '', jenisPengiriman: '', paketKode: '',
        tanggalKirim: new Date().toISOString().split('T')[0]
      };
      this.errors   = {};
      this.submitted = true;
      setTimeout(function () { this.submitted = false; }.bind(this), 4000);
    },

    // ── Nama helper ───────────────────────────────────────
    namaJenis: function (kode) {
      var p = this.pengirimanList.find(function (x) { return x.kode === kode; });
      return p ? 'JNE ' + p.nama : kode;
    },

    // ── Watcher log ───────────────────────────────────────
    _log: function (nama, pesan) {
      this.watcherLog.unshift({ nama: nama, pesan: pesan, waktu: new Date().toLocaleTimeString('id-ID') });
      if (this.watcherLog.length > 6) this.watcherLog.pop();
    }
  }
});
