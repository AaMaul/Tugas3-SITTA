// ============================================================
//  js/components/status-badge.js
//  Komponen: <status-badge>
//  Menampilkan badge status stok + tooltip catatan (hover)
// ============================================================

Vue.component('status-badge', {
  template: '#tpl-badge',

  props: {
    // 'aman' | 'menipis' | 'kosong'
    status: { type: String, required: true },
    // HTML string untuk catatan (ditampilkan saat hover)
    catatan: { type: String, default: '' }
  },

  data: function () {
    return {
      hovered: false
    };
  },

  computed: {
    badgeClass: function () {
      if (this.status === 'aman')    return 'badge badge-success';
      if (this.status === 'menipis') return 'badge badge-warning';
      return 'badge badge-danger';
    },
    badgeLabel: function () {
      if (this.status === 'aman')    return '✅ Aman';
      if (this.status === 'menipis') return '⚠️ Menipis';
      return '🔴 Kosong';
    }
  }
});
