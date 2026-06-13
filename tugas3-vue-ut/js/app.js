// ============================================================
//  js/app.js
//  Root Vue Instance — Inisialisasi, Filters, State Global
//  Tugas Praktik 3 STSI4209
// ============================================================

// ── GLOBAL VUE FILTERS ────────────────────────────────────
// Filter 1: Format harga dengan currency Rp
Vue.filter('currency', function (value) {
  if (!value && value !== 0) return '-';
  return 'Rp ' + Number(value).toLocaleString('id-ID');
});

// Filter 2: Format jumlah dengan satuan "buah"
Vue.filter('buah', function (value) {
  if (value === undefined || value === null) return '-';
  return value + ' buah';
});

// Filter 3: Format tanggal ke format Indonesia "25 Agustus 2025"
Vue.filter('tglIndonesia', function (value) {
  if (!value) return '-';
  var bulan = ['Januari','Februari','Maret','April','Mei','Juni',
               'Juli','Agustus','September','Oktober','November','Desember'];
  var d = new Date(value + 'T00:00:00'); // force local midnight
  return d.getDate() + ' ' + bulan[d.getMonth()] + ' ' + d.getFullYear();
});

// ── ROOT VUE INSTANCE ─────────────────────────────────────
var app = new Vue({
  el: '#app',

  data: {
    // Navigasi tab
    tab: 'stok',   // 'stok' | 'tracking' | 'order'

    // Status loading data
    loading: true,
    error:   null,

    // State data utama (diisi setelah fetch)
    state: {
      stok:          [],
      tracking:      {},
      paket:         [],
      upbjjList:     [],
      kategoriList:  [],
      pengirimanList:[]
    }
  },

  // ── LIFECYCLE: fetch data saat Vue dibuat ────────────────
  created: function () {
    var self = this;
    ApiService.fetchData()
      .then(function (data) {
        self.state.upbjjList     = data.upbjjList;
        self.state.kategoriList  = data.kategoriList;
        self.state.pengirimanList = data.pengirimanList;
        self.state.paket         = data.paket;
        self.state.stok          = data.stok;

        // Tracking bisa berupa array (dari JSON soal) atau object
        if (Array.isArray(data.tracking)) {
          var obj = {};
          data.tracking.forEach(function (item) { Object.assign(obj, item); });
          self.state.tracking = obj;
        } else {
          self.state.tracking = data.tracking || {};
        }

        self.loading = false;
      })
      .catch(function (err) {
        self.error   = err.message;
        self.loading = false;
      });
  },

  methods: {
    // ── Handler: Stok diupdate dari komponen ba-stock-table
    onStokUpdated: function (newStok) {
      this.state.stok = newStok;
    },

    // ── Handler: DO baru dibuat dari komponen order-form
    onDOCreated: function (entry) {
      var key = Object.keys(entry)[0];
      this.$set(this.state.tracking, key, entry[key]);
      // Pindah ke tab tracking setelah berhasil buat DO
      this.tab = 'tracking';
    },

    // ── Handler: Progress step ditambahkan dari do-tracking
    onProgressAdded: function (payload) {
      // payload: { noDO, waktu, keterangan }
      var do_ = this.state.tracking[payload.noDO];
      if (do_) {
        do_.perjalanan.push({
          waktu:      payload.waktu,
          keterangan: payload.keterangan
        });
        // Trigger reaktivitas Vue
        this.$set(this.state.tracking, payload.noDO, Object.assign({}, do_));
      }
    }
  }
});
