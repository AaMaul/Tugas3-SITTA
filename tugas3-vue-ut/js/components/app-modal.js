// ============================================================
//  js/components/app-modal.js
//  Komponen: <app-modal>
//  Modal generik yang bisa digunakan di mana saja
// ============================================================

Vue.component('app-modal', {
  template: '#tpl-modal',

  props: {
    visible: { type: Boolean, default: false },
    title:   { type: String,  default: '' },
    size:    { type: String,  default: 'md' }  // 'sm' | 'md'
  },

  computed: {
    boxClass: function () {
      return this.size === 'sm' ? 'modal-box modal-sm' : 'modal-box';
    }
  },

  methods: {
    close: function () {
      this.$emit('close');
    },
    // Tutup jika klik backdrop
    onBackdrop: function (e) {
      if (e.target === e.currentTarget) this.close();
    }
  }
});
