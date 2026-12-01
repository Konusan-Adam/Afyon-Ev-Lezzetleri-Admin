import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { axmlManifestOlustur } from './AxmlOlusturucu.mjs';
import { axmlSurumGuncelle } from './AxmlSurumYamalayici.mjs';

function adler32Hesapla(tampon) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < tampon.length; i++) {
    a = (a + tampon[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

export function gecerliDexOlustur() {
  const dex = Buffer.alloc(112);
  Buffer.from('dex\n035\0', 'ascii').copy(dex, 0);
  dex.writeUInt32LE(112, 32); // file_size
  dex.writeUInt32LE(112, 36); // header_size
  dex.writeUInt32LE(0x12345678, 40); // endian_tag

  const sha1 = crypto.createHash('sha1').update(dex.subarray(32)).digest();
  sha1.copy(dex, 12);

  const adler = adler32Hesapla(dex.subarray(12));
  dex.writeUInt32LE(adler, 8);
  return dex;
}

function utf16Pool(dizgiler) {
  const ofsetler = [];
  const parcalar = [];
  let pos = 0;
  for (const s of dizgiler) {
    ofsetler.push(pos);
    const body = Buffer.from(s, 'utf16le');
    const rec = Buffer.alloc(2 + body.length + 2);
    rec.writeUInt16LE(s.length, 0);
    body.copy(rec, 2);
    parcalar.push(rec);
    pos += rec.length;
  }
  const veri = Buffer.concat(parcalar);
  const dolgu = (4 - (veri.length % 4)) % 4;
  const baslik = 28;
  const dizgeBas = baslik + dizgiler.length * 4;
  const toplam = dizgeBas + veri.length + dolgu;
  const t = Buffer.alloc(toplam);
  t.writeUInt16LE(0x0001, 0);
  t.writeUInt16LE(baslik, 2);
  t.writeUInt32LE(toplam, 4);
  t.writeUInt32LE(dizgiler.length, 8);
  t.writeUInt32LE(0, 12);
  t.writeUInt32LE(0, 16);
  t.writeUInt32LE(dizgeBas, 20);
  t.writeUInt32LE(0, 24);
  for (let i = 0; i < ofsetler.length; i++) {
    t.writeUInt32LE(ofsetler[i], baslik + i * 4);
  }
  veri.copy(t, dizgeBas);
  return t;
}

function tekTipBolumuOlustur({ typeId, keyIndeksi, globalPoolIndeksi }) {
  // TypeSpec (1 giris)
  const typeSpec = Buffer.alloc(20);
  typeSpec.writeUInt16LE(0x0202, 0);
  typeSpec.writeUInt16LE(16, 2);
  typeSpec.writeUInt32LE(20, 4);
  typeSpec.writeUInt8(typeId, 8);
  typeSpec.writeUInt32LE(1, 12); // entryCount = 1
  typeSpec.writeUInt32LE(0, 16); // config flags = 0

  // ResTable_type (default config)
  const typeHeader = 84; // 20 + ResTable_config(64)
  const entriesStart = typeHeader + 4;
  const entryLen = 16; // ResTable_entry(8) + Res_value(8)
  const typeTotal = entriesStart + entryLen;
  const typeChunk = Buffer.alloc(typeTotal);
  typeChunk.writeUInt16LE(0x0201, 0);
  typeChunk.writeUInt16LE(typeHeader, 2);
  typeChunk.writeUInt32LE(typeTotal, 4);
  typeChunk.writeUInt8(typeId, 8);
  typeChunk.writeUInt32LE(1, 12); // entryCount = 1
  typeChunk.writeUInt32LE(entriesStart, 16);
  typeChunk.writeUInt32LE(64, 20); // ResTable_config.size
  typeChunk.writeUInt32LE(0, typeHeader); // offset[0] = 0

  typeChunk.writeUInt16LE(8, entriesStart); // ResTable_entry.size
  typeChunk.writeUInt16LE(0, entriesStart + 2); // flags
  typeChunk.writeUInt32LE(keyIndeksi, entriesStart + 4); // key index
  typeChunk.writeUInt16LE(8, entriesStart + 8); // Res_value.size
  typeChunk.writeUInt8(0, entriesStart + 10); // res0
  typeChunk.writeUInt8(0x03, entriesStart + 11); // TYPE_STRING
  typeChunk.writeUInt32LE(globalPoolIndeksi, entriesStart + 12);

  return Buffer.concat([typeSpec, typeChunk]);
}

export function minimalResourcesArscOlustur(paketKimligi, uygulamaAdi) {
  const globalPool = utf16Pool([uygulamaAdi, 'res/mipmap-xxxhdpi/ic_launcher.png']);
  const typeStrings = utf16Pool(['string', 'mipmap']);
  const keyStrings = utf16Pool(['app_name', 'ic_launcher']);

  const stringBolumu = tekTipBolumuOlustur({
    typeId: 1, // 0x7f010000 -> app_name
    keyIndeksi: 0,
    globalPoolIndeksi: 0,
  });
  const mipmapBolumu = tekTipBolumuOlustur({
    typeId: 2, // 0x7f020000 -> ic_launcher
    keyIndeksi: 1,
    globalPoolIndeksi: 1,
  });

  const pkgGovde = Buffer.concat([typeStrings, keyStrings, stringBolumu, mipmapBolumu]);
  const pkgBaslik = Buffer.alloc(288);
  pkgBaslik.writeUInt16LE(0x0200, 0);
  pkgBaslik.writeUInt16LE(288, 2);
  pkgBaslik.writeUInt32LE(288 + pkgGovde.length, 4);
  pkgBaslik.writeUInt32LE(0x7f, 8); // id = 0x7f
  Buffer.from(paketKimligi.slice(0, 127), 'utf16le').copy(pkgBaslik, 12);
  pkgBaslik.writeUInt32LE(288, 268); // typeStrings offset
  pkgBaslik.writeUInt32LE(2, 272); // lastPublicType
  pkgBaslik.writeUInt32LE(288 + typeStrings.length, 276); // keyStrings offset
  pkgBaslik.writeUInt32LE(2, 280); // lastPublicKey

  const pkgChunk = Buffer.concat([pkgBaslik, pkgGovde]);
  const tableBaslik = Buffer.alloc(12);
  tableBaslik.writeUInt16LE(0x0002, 0);
  tableBaslik.writeUInt16LE(12, 2);
  tableBaslik.writeUInt32LE(12 + globalPool.length + pkgChunk.length, 4);
  tableBaslik.writeUInt32LE(1, 8); // packageCount

  return Buffer.concat([tableBaslik, globalPool, pkgChunk]);
}

function dizinDosyalariniTopla(kokDizin, taban = kokDizin) {
  const sonuclar = [];
  if (!fs.existsSync(kokDizin)) return sonuclar;
  for (const giris of fs.readdirSync(kokDizin, { withFileTypes: true })) {
    const tamYol = path.join(kokDizin, giris.name);
    if (giris.isDirectory()) {
      sonuclar.push(...dizinDosyalariniTopla(tamYol, taban));
    } else if (giris.isFile()) {
      // Kendi icinde APK gomulmesini kesinlikle engelle
      if (giris.name.toLowerCase().endsWith('.apk')) continue;
      sonuclar.push({
        tamYol,
        goreceliYol: path.relative(taban, tamYol).replace(/\\/g, '/'),
      });
    }
  }
  return sonuclar;
}

function zipDortBaytHizala(zipTampon) {
  const buf = Buffer.from(zipTampon);
  let eocdOff = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen === buf.length) {
        eocdOff = i;
        break;
      }
    }
  }
  if (eocdOff === -1) {
    throw new Error('Gecersiz ZIP: EOCD bulunamadi.');
  }

  const cdOff = buf.readUInt32LE(eocdOff + 16);
  const entryCount = buf.readUInt16LE(eocdOff + 8);
  const girisler = [];
  let p = cdOff;
  for (let i = 0; i < entryCount; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) {
      throw new Error('Gecersiz ZIP: Central Directory basligi bozuk.');
    }
    const method = buf.readUInt16LE(p + 10);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const lfhOff = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    const cdSize = 46 + nameLen + extraLen + commentLen;
    girisler.push({ name, method, cdOff: p, cdSize, lfhOff });
    p += cdSize;
  }

  // resources.arsc en basa konur (offset=0 => 30+14=44, 44%4===0 => extraLen=0)
  const sirali = [...girisler].sort((a, b) => {
    if (a.name === 'resources.arsc') return -1;
    if (b.name === 'resources.arsc') return 1;
    return a.lfhOff - b.lfhOff;
  });

  const localParcalar = [];
  const cdParcalar = [];
  let yeniLfhOff = 0;

  for (const g of sirali) {
    const lfh = g.lfhOff;
    if (buf.readUInt32LE(lfh) !== 0x04034b50) {
      throw new Error(`Gecersiz Local File Header: ${g.name}`);
    }
    const lfhNameLen = buf.readUInt16LE(lfh + 26);
    const lfhExtraLen = buf.readUInt16LE(lfh + 28);
    const compressedSize = buf.readUInt32LE(lfh + 18);
    const veriBas = lfh + 30 + lfhNameLen + lfhExtraLen;
    const veri = buf.subarray(veriBas, veriBas + compressedSize);
    const nameBytes = buf.subarray(lfh + 30, lfh + 30 + lfhNameLen);

    const hizala = g.method === 0 && !g.name.endsWith('/');
    const pad = hizala ? (4 - ((yeniLfhOff + 30 + lfhNameLen) % 4)) % 4 : 0;
    const yeniExtra = Buffer.alloc(pad);

    const yeniLfh = Buffer.alloc(30 + lfhNameLen + pad);
    buf.subarray(lfh, lfh + 30).copy(yeniLfh, 0);
    yeniLfh.writeUInt16LE(pad, 28);
    nameBytes.copy(yeniLfh, 30);
    if (pad > 0) yeniExtra.copy(yeniLfh, 30 + lfhNameLen);

    localParcalar.push(yeniLfh, veri);

    const cdNameLen = buf.readUInt16LE(g.cdOff + 28);
    const cdCommentLen = buf.readUInt16LE(g.cdOff + 32);
    const cdOldExtraLen = buf.readUInt16LE(g.cdOff + 30);
    const yeniCd = Buffer.alloc(46 + cdNameLen + pad + cdCommentLen);
    buf.subarray(g.cdOff, g.cdOff + 46 + cdNameLen).copy(yeniCd, 0);
    yeniCd.writeUInt16LE(pad, 30);
    yeniCd.writeUInt32LE(yeniLfhOff, 42);
    if (pad > 0) yeniExtra.copy(yeniCd, 46 + cdNameLen);
    if (cdCommentLen > 0) {
      buf
        .subarray(
          g.cdOff + 46 + cdNameLen + cdOldExtraLen,
          g.cdOff + 46 + cdNameLen + cdOldExtraLen + cdCommentLen
        )
        .copy(yeniCd, 46 + cdNameLen + pad);
    }
    cdParcalar.push(yeniCd);

    yeniLfhOff += yeniLfh.length + veri.length;
  }

  const yeniLocalTampon = Buffer.concat(localParcalar);
  const yeniCdTampon = Buffer.concat(cdParcalar);
  const eocdTampon = Buffer.from(buf.subarray(eocdOff));
  eocdTampon.writeUInt32LE(yeniCdTampon.length, 12);
  eocdTampon.writeUInt32LE(yeniLocalTampon.length, 16);

  return new Uint8Array(Buffer.concat([yeniLocalTampon, yeniCdTampon, eocdTampon]));
}

export async function distVeKaynaklariApkyaylaBirlestir({
  sablonApkYolu,
  distDizini,
  rawDizini,
  ikonYolu,
  manifestXmlYolu,
  dosyaYollariXmlYolu,
  kimlikBilgisi,
}) {
  if (!sablonApkYolu || !fs.existsSync(sablonApkYolu)) {
    throw new Error(
      'Derlenmis sablon APK (android/sablon/*.apk) ve Android SDK bulunamadi. Calisan bir APK icin Android SDK veya hazir sablon APK gereklidir.'
    );
  }

  const zip = await JSZip.loadAsync(fs.readFileSync(sablonApkYolu));
  const mod = 'mevcut-sablon-guncelleme';

  // Eski imza ve eski web varliklarini temizle, tum kaynak medya/arsc dosyalarini STORE olarak koru
  for (const yol of Object.keys(zip.files)) {
    const giris = zip.files[yol];
    if (giris.dir) continue;
    if (yol.startsWith('META-INF/') || yol.startsWith('assets/www/')) {
      zip.remove(yol);
      continue;
    }
    const alt = yol.toLowerCase();
    if (
      yol === 'resources.arsc' ||
      alt.endsWith('.wav') ||
      alt.endsWith('.png') ||
      alt.endsWith('.jpg') ||
      alt.endsWith('.jpeg')
    ) {
      const veri = await giris.async('nodebuffer');
      zip.file(yol, veri, { compression: 'STORE' });
    }
  }

  // Raw zil seslerini gom (sikistirmasiz STORE — Android MediaPlayer icin gereklidir)
  if (fs.existsSync(rawDizini)) {
    for (const dosya of fs.readdirSync(rawDizini)) {
      if (dosya.toLowerCase().endsWith('.apk')) continue;
      zip.file(`res/raw/${dosya}`, fs.readFileSync(path.join(rawDizini, dosya)), {
        compression: 'STORE',
      });
    }
  }

  // Derlenmis sablonda ikili (binary) res/xml/dosya_yollari.xml ve mipmap ikonlari zaten vardir;
  // duz metin XML ile ezmek Android kaynak ayristirmasini bozar.
  if (!zip.file('res/xml/dosya_yollari.xml') && dosyaYollariXmlYolu && fs.existsSync(dosyaYollariXmlYolu)) {
    zip.file('res/xml/dosya_yollari.xml', fs.readFileSync(dosyaYollariXmlYolu), {
      compression: 'DEFLATE',
    });
  }
  const derlenmisIkonVar = Object.keys(zip.files).some(
    (y) => y.startsWith('res/mipmap-') && y.endsWith('/ic_launcher.png')
  );
  if (!derlenmisIkonVar && ikonYolu && fs.existsSync(ikonYolu)) {
    zip.file('res/mipmap-xxxhdpi-v4/ic_launcher.png', fs.readFileSync(ikonYolu), {
      compression: 'STORE',
    });
  }
  const sablonManifest = zip.file('AndroidManifest.xml');
  if (sablonManifest) {
    const mevcutAxml = await sablonManifest.async('nodebuffer');
    const yamaliAxml = axmlSurumGuncelle(
      mevcutAxml,
      kimlikBilgisi.surumKodu,
      kimlikBilgisi.surumAdi
    );
    zip.file('AndroidManifest.xml', yamaliAxml, { compression: 'DEFLATE' });
  }

  if (manifestXmlYolu && fs.existsSync(manifestXmlYolu)) {
    zip.file('assets/uygulama-kimligi.json', JSON.stringify(kimlikBilgisi, null, 2), {
      compression: 'DEFLATE',
    });
  }

  // dist/ ciktisini assets/www/ icine gom (.apk dosyalarini haric tutarak)
  const webDosyalari = dizinDosyalariniTopla(distDizini);
  for (const dosya of webDosyalari) {
    const uzanti = path.extname(dosya.goreceliYol).toLowerCase();
    const sikistirmasiz = ['.png', '.jpg', '.jpeg', '.webp', '.wav', '.mp3', '.ogg'].includes(uzanti);
    zip.file(`assets/www/${dosya.goreceliYol}`, fs.readFileSync(dosya.tamYol), {
      compression: sikistirmasiz ? 'STORE' : 'DEFLATE',
    });
  }

  const hizasizTampon = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const hamTampon = zipDortBaytHizala(hizasizTampon);
  return { hamTampon, mod, webDosyaSayisi: webDosyalari.length };
}
