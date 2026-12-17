// Tranzit.ug shared helpers: WhatsApp button, footer, cart badge.
(function () {
  var WA = 'https://wa.me/256759870704';
  window.TRANZIT_WA = WA;
  window.tranzitCartCount = function () {
    try {
      return JSON.parse(localStorage.getItem('tranzitCart') || '[]')
        .reduce(function (s, x) { return s + (Number(x.qty) || 1); }, 0);
    } catch (e) { return 0; }
  };
  window.syncCartBadge = function () {
    var el = document.getElementById('cartCount');
    if (el) el.textContent = window.tranzitCartCount();
  };
  window.escapeHtml = function (v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  window.showToast = function (msg) {
    var t = document.getElementById('tranzitToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'tranzitToast';
      t.className = 'tranzit-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(window._tranzitToastTimer);
    window._tranzitToastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  };
  function init() {
    window.syncCartBadge();
    if (!document.querySelector('.whatsapp-float')) {
      var a = document.createElement('a');
      a.className = 'whatsapp-float';
      a.href = WA + '?text=' + encodeURIComponent('Hello Tranzit.ug, I need help with an order.');
      a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', 'Chat with Tranzit.ug on WhatsApp');
      a.textContent = '💬 WhatsApp us';
      document.body.appendChild(a);
    }
    var slot = document.getElementById('siteFooter');
    if (slot && !slot.innerHTML.trim()) {
      slot.innerHTML =
        '<nav class="footer-links" aria-label="Footer">' +
        '<a href="about.html">About Tranzit</a><a href="contact.html">Contact</a>' +
        '<a href="delivery.html">Delivery</a><a href="returns.html">Returns &amp; Refunds</a>' +
        '<a href="terms.html">Terms</a><a href="privacy.html">Privacy</a>' +
        '<a href="help.html">Help/FAQ</a><a href="sell.html">Sell on Tranzit</a></nav>' +
        '<div class="footer-brand"><b>Tranzit.ug</b>' +
        '<span>New Pioneer Mall, Kampala, Uganda</span>' +
        '<span><a href="tel:+256759870704">+256 759 870 704</a> · ' +
        '<a href="mailto:Walakirae@gmail.com">Walakirae@gmail.com</a></span>' +
        '<span>© 2026 Tranzit.ug</span></div>';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
