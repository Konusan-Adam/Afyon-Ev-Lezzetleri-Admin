import {
  belgeGetir,
  belgeKaydet,
  belgeSil,
  canliFirebaseAktifMi,
  koleksiyonGetir,
} from '@/src/veritabani/VeritabaniServisi';
import { GelAlSubesi, Kullanici } from '@/src/veritabani/VeriTipleri';
import {
  kullaniciBelgeIdOlustur,
  subeMuduruMu,
  telefonuOnBirHaneliyeCevir,
  telefonuOnHaneliyeCevir,
} from '@/src/MalzemeCekmeceleri/Kimlik/kullaniciAnahtarYardimcisi';
import { hosgeldinEpostasiGonder } from '@/src/MalzemeCekmeceleri/Eposta/epostaServisi';
import { epostaGecerliMi } from '@/src/MalzemeCekmeceleri/Eposta/epostaTipleri';

export interface SubeYetkiliAtamaGirdisi {
  sube_id: string;
  sube_adi?: string;
  ad_soyad: string;
  telefon: string;
  eposta: string;
  sifre?: string;
  isletme_adi?: string;
  eski_telefon?: string;
}

export async function subeMudurKullanicisiGetir(telefon: string): Promise<Kullanici | null> {
  if (!canliFirebaseAktifMi() || !telefon) return null;
  try {
    const onBirTel = telefonuOnBirHaneliyeCevir(telefon);
    const onHaneTel = telefonuOnHaneliyeCevir(telefon);
    const yeniBelge = await belgeGetir<Kullanici>(
      'kullanicilar',
      kullaniciBelgeIdOlustur(onBirTel, 'sube_muduru')
    );
    if (yeniBelge && subeMuduruMu(yeniBelge.rol)) return yeniBelge;

    const kullanicilar = await koleksiyonGetir<Kullanici>('kullanicilar');
    return (
      kullanicilar.find(
        (k) =>
          telefonuOnHaneliyeCevir(k.telefon || '') === onHaneTel &&
          subeMuduruMu(k.rol)
      ) || null
    );
  } catch {
    return null;
  }
}

export async function subeyeMudurAta(girdi: SubeYetkiliAtamaGirdisi): Promise<boolean> {
  const { sube_id, sube_adi, ad_soyad, telefon, eposta, sifre, isletme_adi, eski_telefon } = girdi;
  try {
    const temizSubeId = String(sube_id || '').trim();
    const temizEposta = String(eposta || '').trim().toLowerCase();
    const kullaniciSifresi = sifre?.trim() || '';
    const duzgunTel = telefonuOnBirHaneliyeCevir(telefon);
    if (!temizSubeId || !duzgunTel || !epostaGecerliMi(temizEposta) || kullaniciSifresi.length < 4) return false;

    let gercekSubeId = temizSubeId;
    let gercekSubeAdi = sube_adi || 'Gel-Al Şubesi';

    if (canliFirebaseAktifMi()) {
      const gercekSube = await belgeGetir<GelAlSubesi>('gel_al_subeleri', temizSubeId);
      if (!gercekSube) {
        console.warn('Geçersiz veya bulunamayan şube ID ile yönetici ataması engellendi:', temizSubeId);
        return false;
      }

      gercekSubeId = gercekSube.id || temizSubeId;
      gercekSubeAdi = gercekSube.ad || gercekSubeAdi;
      const isletme = isletme_adi || `Afyon Ev Lezzetleri ${gercekSubeAdi}`;

      const subeGuncellendi = await belgeKaydet('gel_al_subeleri', gercekSubeId, {
        yetkili_telefon: duzgunTel,
        yetkili_adi: ad_soyad.trim(),
        yetkili_eposta: temizEposta,
      });
      if (!subeGuncellendi) return false;

      if (eski_telefon && telefonuOnBirHaneliyeCevir(eski_telefon) !== duzgunTel) {
        const eskiOnBir = telefonuOnBirHaneliyeCevir(eski_telefon);
        await belgeSil('kullanicilar', kullaniciBelgeIdOlustur(eskiOnBir, 'sube_muduru'));
        await belgeSil('kullanicilar', `sube_admin_${eski_telefon.replace(/\D/g, '')}`);
      }

      const hedefId = kullaniciBelgeIdOlustur(duzgunTel, 'sube_muduru');
      await belgeSil('kullanicilar', `sube_admin_${duzgunTel.replace(/\D/g, '')}`);
      const kullaniciKaydedildi = await belgeKaydet('kullanicilar', hedefId, {
        id: hedefId,
        kimlik: hedefId,
        ad_soyad: ad_soyad.trim(),
        telefon: duzgunTel,
        eposta: temizEposta,
        rol: 'sube_muduru',
        sube_id: gercekSubeId,
        isletme_adi: isletme,
        onayli_mi: true,
        onay_durumu: 'onaylandi',
        askida_mi: false,
        sifre: kullaniciSifresi,
      });
      if (kullaniciKaydedildi) {
        void hosgeldinEpostasiGonder({
          aliciEposta: temizEposta,
          adSoyad: ad_soyad.trim(),
          rolEtiketi: `Şube Müdürü (${gercekSubeAdi})`,
        });
      }
      return kullaniciKaydedildi;
    }
    return true;
  } catch (hata) {
    console.error('Şube müdürü atama hatası:', hata);
    return false;
  }
}

export async function subedenMudurKaldir(sube_id: string, telefon?: string): Promise<boolean> {
  try {
    const temizSubeId = String(sube_id || '').trim();
    if (!temizSubeId) return false;

    if (canliFirebaseAktifMi()) {
      const gercekSube = await belgeGetir<GelAlSubesi>('gel_al_subeleri', temizSubeId);
      if (gercekSube) {
        await belgeKaydet('gel_al_subeleri', gercekSube.id || temizSubeId, {
          yetkili_telefon: '',
          yetkili_adi: '',
        });
      }

      const kullanicilar = await koleksiyonGetir<Kullanici>('kullanicilar');
      const onHane = telefon ? telefonuOnHaneliyeCevir(telefon) : '';
      const silinecekler = kullanicilar.filter(
        (k) =>
          subeMuduruMu(k.rol) &&
          (k.sube_id === temizSubeId ||
            (onHane && telefonuOnHaneliyeCevir(k.telefon || '') === onHane))
      );
      for (const k of silinecekler) {
        const id = k.id || k.kimlik;
        if (id) await belgeSil('kullanicilar', id);
      }
      if (onHane) {
        const onBir = telefonuOnBirHaneliyeCevir(onHane);
        await belgeSil('kullanicilar', kullaniciBelgeIdOlustur(onBir, 'sube_muduru'));
        await belgeSil('kullanicilar', `sube_admin_${onHane}`);
        await belgeSil('kullanicilar', `sube_admin_${onBir}`);
      }
    }
    return true;
  } catch (hata) {
    console.error('Şube müdürü kaldırma hatası:', hata);
    return false;
  }
}
