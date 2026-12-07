export async function superAdminHesabiniSenkronizeEt(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('afyon_patron_guvenlik_muhru');
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('afyon_patron_guvenlik_muhru');
    }
    const kayitli = localStorage.getItem('afyon_oturum_kullanici');
    if (kayitli) {
      const ayristirilan = JSON.parse(kayitli);
      if (ayristirilan && typeof ayristirilan === 'object' && 'sifre' in ayristirilan) {
        delete ayristirilan.sifre;
        localStorage.setItem('afyon_oturum_kullanici', JSON.stringify(ayristirilan));
      }
    }
  } catch {}
}
