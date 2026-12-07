# Afyon Ev Lezzetleri — Firestore Veri Değişmezleri ve Güvenlik Tasarımı

## Veri Değişmezleri (Data Invariants)
1. Tüm belge kimlikleri (`{docId}`) yalnızca `[a-zA-Z0-9_-]` karakterlerinden oluşmalı ve 1-128 karakter sınırını aşmamalıdır.
2. `kullanicilar` koleksiyonu üzerinden istemci tarafında `'super_admin'`, `'admin'` veya `'yonetici'` rolünde yeni hesap oluşturulamaz veya mevcut bir yönetici rolü değiştirilemez; Süper Admin kimlik doğrulaması yalnızca sunucu kasası (`/api/yonetim/*`) üzerinden yürütülür.
3. `siparisler` ve `tamamlanan_siparisler` kayıtları geçerli tutar (`>= 0` ve `<= 1000000`), geçerli durum dizesi ve zorunlu kimlik boyutlarına uymalıdır.
4. `hukuki_onay_loglari` kayıtları yalnızca eklenebilir (`append-only`) niteliktedir; oluşturulduktan sonra istemci tarafından değiştirilemez veya silinemez.
5. `mutfak_afisleri`, `coklu_menuler` ve `varyasyon_sablonlari` koleksiyonları boş başlık, geçersiz fiyat veya aşırı büyük yükler içeremez.
6. Her koleksiyonda toplam alan sayısı ve metin uzunlukları sınırlandırılmıştır.

## Reddedilmesi Gereken Geçersiz Yük Örnekleri (12 Durum)
1. **Geçersiz Belge Kimliği:** `/siparisler/../../../etc/passwd` -> reddedilir (`isValidId` eşleşmez).
2. **Aşırı Uzun Kimlik:** `/yemekler/${'a'.repeat(300)}` -> reddedilir (`id.size() <= 128`).
3. **Rol Yükseltme (Create):** `kullanicilar/tel_0500_super_admin` içine `{ rol: 'super_admin', ad_soyad: 'Saldirgan' }` yazma -> reddedilir.
4. **Rol Yükseltme (Update):** Mevcut müşteri profilinde `rol` alanını `'admin'` veya `'yonetici'` yapma -> reddedilir.
5. **Yönetici Hesabı Üzerine Yazma:** Var olan bir `super_admin` belgesini istemciden güncelleme veya silme -> reddedilir.
6. **Hukuki Delil Değiştirme:** `hukuki_onay_loglari/{logId}` belgesinde `update` isteği -> reddedilir.
7. **Hukuki Delil Silme:** `hukuki_onay_loglari/{logId}` belgesinde `delete` isteği -> reddedilir.
8. **Negatif Sipariş Tutarı:** `siparisler/{id}` içine `{ mutfak_id: 'm1', toplam_tutar: -150, durum: 'bekliyor' }` yazma -> reddedilir.
9. **Sıfır/Negatif Yemek Fiyatı:** `yemekler/{id}` içine `{ fiyat: 0, baslik: 'Test' }` yazma -> reddedilir.
10. **Aşırı Büyük GPS Konumu / Tip Bozukluğu:** `kurye_konumlari/{id}` içine `{ enlem: 'merhaba', boylam: 30.5 }` yazma -> reddedilir.
11. **Geçersiz Hakediş Hareketi:** `hakedis_hareketleri/{id}` içine `{ rol: 'admin', net_tutar: -10 }` yazma -> reddedilir.
12. **Boş/Devasa Varyasyon Şablonu:** `varyasyon_sablonlari/{id}` içine `{ baslik: '', kategori: 'Manti' }` veya 500 karakter üzeri başlık yazma -> reddedilir.
