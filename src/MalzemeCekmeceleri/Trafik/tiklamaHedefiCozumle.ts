function metinTemizle(metin: string | null | undefined, maxUzunluk = 65): string {
  return String(metin || '')
    .replace(/\|/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxUzunluk);
}

function hassasGirdiMi(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): boolean {
  const tip = (el.getAttribute('type') || '').toLowerCase();
  if (tip === 'password' || tip === 'tel' || tip === 'hidden') return true;
  const ozellikler = `${el.name || ''} ${el.id || ''} ${el.getAttribute('placeholder') || ''} ${el.getAttribute('autocomplete') || ''}`.toLowerCase();
  return /sifre|şifre|password|pin|otp|totp|kod|kurtarma|kart|cvv|iban/.test(ozellikler);
}

export function tiklananElemanEtiketiniCozumle(hedef: EventTarget | null): string | null {
  if (!(hedef instanceof Element)) return null;
  if (hedef.closest('[data-trafik-yoksay]')) return null;

  const etkilesimli =
    hedef.closest('[data-trafik-etiket], button, a, [role="button"], [role="tab"], input, select, summary, label') ||
    hedef;

  const ozelEtiket = etkilesimli.getAttribute('data-trafik-etiket');
  if (ozelEtiket) {
    return metinTemizle(ozelEtiket);
  }

  if (etkilesimli instanceof HTMLInputElement || etkilesimli instanceof HTMLTextAreaElement || etkilesimli instanceof HTMLSelectElement) {
    if (hassasGirdiMi(etkilesimli)) {
      return 'Güvenlik / Giriş Alanı';
    }
    const alanAdi =
      etkilesimli.getAttribute('aria-label') ||
      etkilesimli.getAttribute('placeholder') ||
      etkilesimli.name ||
      'Metin Alanı';
    return `Alan: ${metinTemizle(alanAdi, 48)}`;
  }

  const etiketMetni =
    etkilesimli.getAttribute('aria-label') ||
    etkilesimli.getAttribute('title') ||
    (etkilesimli as HTMLElement).innerText ||
    etkilesimli.textContent;

  const temiz = metinTemizle(etiketMetni, 60);
  if (!temiz || temiz.length < 2) return null;

  if (etkilesimli.tagName === 'A') return `Bağlantı: ${temiz}`;
  if (etkilesimli.tagName === 'BUTTON' || etkilesimli.getAttribute('role') === 'button') {
    return `Buton: ${temiz}`;
  }
  return `Tıklama: ${temiz}`;
}

export function aramaGirdisiniCozumle(hedef: EventTarget | null): string | null {
  if (!(hedef instanceof HTMLInputElement || hedef instanceof HTMLSelectElement)) return null;
  if (hassasGirdiMi(hedef)) return null;

  if (hedef instanceof HTMLSelectElement) {
    const secili = hedef.options[hedef.selectedIndex]?.text || hedef.value;
    const temiz = metinTemizle(secili, 48);
    return temiz ? `Seçim: ${temiz}` : null;
  }

  const tip = (hedef.type || 'text').toLowerCase();
  if (tip !== 'search' && tip !== 'text') return null;

  const deger = metinTemizle(hedef.value, 45);
  if (!deger || deger.length < 2) return null;

  const ipucu = `${hedef.placeholder || ''} ${hedef.getAttribute('aria-label') || ''}`.toLowerCase();
  if (/ara|search|filtre|bul/.test(ipucu) || tip === 'search') {
    return `Arama: "${deger}"`;
  }
  return null;
}
