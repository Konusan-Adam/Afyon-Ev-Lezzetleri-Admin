// Android Binary XML (AXML) Sürüm Yamalayıcı
// Mevcut derlenmiş AndroidManifest.xml içindeki versionCode ve versionName değerlerini günceller.

function utf16MetinKodla(metin) {
  const karakterTampon = Buffer.from(metin, 'utf16le');
  const sonuc = Buffer.alloc(2 + karakterTampon.length + 2);
  sonuc.writeUInt16LE(metin.length, 0);
  karakterTampon.copy(sonuc, 2);
  sonuc.writeUInt16LE(0, 2 + karakterTampon.length);
  return sonuc;
}

function utf8UzunlukOku(tampon, konum) {
  const ilk = tampon[konum];
  if ((ilk & 0x80) !== 0) {
    const ikinci = tampon[konum + 1];
    return { deger: ((ilk & 0x7f) << 8) | ikinci, bayt: 2 };
  }
  return { deger: ilk, bayt: 1 };
}

function stringHavuzuCoz(tampon, havuzBaslangici) {
  const tip = tampon.readUInt16LE(havuzBaslangici);
  if (tip !== 0x0001) {
    throw new Error(`Beklenen RES_STRING_POOL_TYPE (0x0001) bulunamadı: 0x${tip.toString(16)}`);
  }

  const baslikBoyutu = tampon.readUInt16LE(havuzBaslangici + 2);
  const parcaBoyutu = tampon.readUInt32LE(havuzBaslangici + 4);
  const dizgeSayisi = tampon.readUInt32LE(havuzBaslangici + 8);
  const stilSayisi = tampon.readUInt32LE(havuzBaslangici + 12);
  const bayraklar = tampon.readUInt32LE(havuzBaslangici + 16);
  const dizgeBaslangici = tampon.readUInt32LE(havuzBaslangici + 20);
  const stilBaslangici = tampon.readUInt32LE(havuzBaslangici + 24);
  const utf8Mi = (bayraklar & 0x100) !== 0;

  const dizgiler = [];
  for (let i = 0; i < dizgeSayisi; i++) {
    const goreceliOfset = tampon.readUInt32LE(havuzBaslangici + baslikBoyutu + i * 4);
    const veriKonum = havuzBaslangici + dizgeBaslangici + goreceliOfset;
    if (utf8Mi) {
      const u16Bilgi = utf8UzunlukOku(tampon, veriKonum);
      const u8Bilgi = utf8UzunlukOku(tampon, veriKonum + u16Bilgi.bayt);
      const bas = veriKonum + u16Bilgi.bayt + u8Bilgi.bayt;
      dizgiler.push(tampon.subarray(bas, bas + u8Bilgi.deger).toString('utf8'));
    } else {
      const uzunluk = tampon.readUInt16LE(veriKonum);
      dizgiler.push(tampon.subarray(veriKonum + 2, veriKonum + 2 + uzunluk * 2).toString('utf16le'));
    }
  }

  const stilOfsetleri = [];
  for (let i = 0; i < stilSayisi; i++) {
    stilOfsetleri.push(
      tampon.readUInt32LE(havuzBaslangici + baslikBoyutu + dizgeSayisi * 4 + i * 4)
    );
  }
  const stilVerisi =
    stilSayisi > 0 && stilBaslangici > 0
      ? Buffer.from(tampon.subarray(havuzBaslangici + stilBaslangici, havuzBaslangici + parcaBoyutu))
      : Buffer.alloc(0);

  return {
    parcaBoyutu,
    dizgiler,
    stilOfsetleri,
    stilVerisi,
  };
}

function stringHavuzuOlustur({ dizgiler, stilOfsetleri, stilVerisi }) {
  const ofsetler = [];
  const kodluParcalar = [];
  let konum = 0;

  for (const s of dizgiler) {
    ofsetler.push(konum);
    const parca = utf16MetinKodla(s);
    kodluParcalar.push(parca);
    konum += parca.length;
  }

  const birlesikDizgeVerisi = Buffer.concat(kodluParcalar);
  const dolgu = (4 - (birlesikDizgeVerisi.length % 4)) % 4;
  const dizgeVeriUzunlugu = birlesikDizgeVerisi.length + dolgu;

  const baslikBoyutu = 28;
  const indeksAlaniBoyutu = (dizgiler.length + stilOfsetleri.length) * 4;
  const dizgeBaslangici = baslikBoyutu + indeksAlaniBoyutu;
  const stilBaslangici = stilOfsetleri.length > 0 ? dizgeBaslangici + dizgeVeriUzunlugu : 0;
  const toplamBoyut = dizgeBaslangici + dizgeVeriUzunlugu + stilVerisi.length;

  const sonuc = Buffer.alloc(toplamBoyut);
  sonuc.writeUInt16LE(0x0001, 0);
  sonuc.writeUInt16LE(baslikBoyutu, 2);
  sonuc.writeUInt32LE(toplamBoyut, 4);
  sonuc.writeUInt32LE(dizgiler.length, 8);
  sonuc.writeUInt32LE(stilOfsetleri.length, 12);
  sonuc.writeUInt32LE(0, 16); // UTF-16LE
  sonuc.writeUInt32LE(dizgeBaslangici, 20);
  sonuc.writeUInt32LE(stilBaslangici, 24);

  for (let i = 0; i < ofsetler.length; i++) {
    sonuc.writeUInt32LE(ofsetler[i], baslikBoyutu + i * 4);
  }
  for (let i = 0; i < stilOfsetleri.length; i++) {
    sonuc.writeUInt32LE(stilOfsetleri[i], baslikBoyutu + (dizgiler.length + i) * 4);
  }

  birlesikDizgeVerisi.copy(sonuc, dizgeBaslangici);
  if (stilVerisi.length > 0) {
    stilVerisi.copy(sonuc, stilBaslangici);
  }

  return sonuc;
}

export function axmlSurumGuncelle(hamTampon, surumKodu, surumAdi) {
  const tampon = Buffer.from(hamTampon);
  if (tampon.length < 16 || tampon.readUInt16LE(0) !== 0x0003) {
    throw new Error('Geçersiz AXML dosyası (RES_XML_TYPE bulunamadı).');
  }

  const havuzBas = tampon.readUInt16LE(2);
  const havuz = stringHavuzuCoz(tampon, havuzBas);
  const geriKalan = Buffer.from(tampon.subarray(havuzBas + havuz.parcaBoyutu));

  let konum = 0;
  let versionCodeGuncellendi = false;
  let versionNameGuncellendi = false;

  while (konum + 8 <= geriKalan.length) {
    const parcaTipi = geriKalan.readUInt16LE(konum);
    const parcaBoyutu = geriKalan.readUInt32LE(konum + 4);
    if (parcaBoyutu < 8 || konum + parcaBoyutu > geriKalan.length) break;

    if (parcaTipi === 0x0102 && parcaBoyutu >= 36) {
      const etiketIndeksi = geriKalan.readUInt32LE(konum + 20);
      if (havuz.dizgiler[etiketIndeksi] === 'manifest') {
        const nitelikBas = geriKalan.readUInt16LE(konum + 24);
        const nitelikBoyutu = geriKalan.readUInt16LE(konum + 26);
        const nitelikSayisi = geriKalan.readUInt16LE(konum + 28);
        const ilkNitelik = konum + 16 + nitelikBas;

        for (let i = 0; i < nitelikSayisi; i++) {
          const off = ilkNitelik + i * nitelikBoyutu;
          if (off + 20 > konum + parcaBoyutu) break;

          const adIndeksi = geriKalan.readUInt32LE(off + 4);
          const nitelikAdi = havuz.dizgiler[adIndeksi];
          const veriTipi = geriKalan.readUInt8(off + 15);

          if (nitelikAdi === 'versionCode' && (veriTipi === 0x10 || veriTipi === 0x11)) {
            geriKalan.writeUInt32LE(Number(surumKodu) >>> 0, off + 16);
            versionCodeGuncellendi = true;
          } else if (nitelikAdi === 'versionName') {
            const yeniDizgeIndeksi = havuz.dizgiler.length;
            havuz.dizgiler.push(String(surumAdi));
            geriKalan.writeInt32LE(yeniDizgeIndeksi, off + 8);
            geriKalan.writeUInt8(0x03, off + 15);
            geriKalan.writeUInt32LE(yeniDizgeIndeksi >>> 0, off + 16);
            versionNameGuncellendi = true;
          }
        }
        break;
      }
    }

    konum += parcaBoyutu;
  }

  if (!versionCodeGuncellendi || !versionNameGuncellendi) {
    throw new Error(
      `AXML manifest sürüm alanları bulunamadı (versionCode=${versionCodeGuncellendi}, versionName=${versionNameGuncellendi}).`
    );
  }

  const yeniHavuz = stringHavuzuOlustur(havuz);
  const ustBaslik = Buffer.alloc(8);
  ustBaslik.writeUInt16LE(0x0003, 0);
  ustBaslik.writeUInt16LE(8, 2);
  ustBaslik.writeUInt32LE(8 + yeniHavuz.length + geriKalan.length, 4);

  return Buffer.concat([ustBaslik, yeniHavuz, geriKalan]);
}
