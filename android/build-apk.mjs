import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import JSZip from 'jszip';
import { ApkSigner, SigningKey } from 'apk_sign_ts';
import { imzaAnahtariniHazirla } from './yardimcilar/ImzaDeposuOlusturucu.mjs';
import { hazirZilSesleriniUret } from './yardimcilar/ZilSesiUretici.mjs';
import { distVeKaynaklariApkyaylaBirlestir } from './yardimcilar/SablonApkOlusturucu.mjs';

const KOK_DIZIN = path.resolve(import.meta.dirname, '..');
const ANDROID_DIZIN = path.join(KOK_DIZIN, 'android');
const DIST_DIZIN = path.join(KOK_DIZIN, 'dist');
const CIKTI_DIZIN = path.join(ANDROID_DIZIN, 'cikti');
const RAW_DIZIN = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'res', 'raw');
const IKON_KAYNAK = path.join(KOK_DIZIN, 'public', 'favicon.png');
const IKON_HEDEF = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'res', 'mipmap-xxxhdpi', 'ic_launcher.png');
const MANIFEST_YOLU = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'AndroidManifest.xml');
const DOSYA_YOLLARI_XML = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'res', 'xml', 'dosya_yollari.xml');

function aracBul(komut) {
  try {
    return execFileSync('which', [komut], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    const sdkKok = sdkKokDiziniBul();
    if (sdkKok) {
      const buildTools = path.join(sdkKok, 'build-tools');
      if (fs.existsSync(buildTools)) {
        const surumler = fs.readdirSync(buildTools).sort().reverse();
        for (const s of surumler) {
          const aday = path.join(buildTools, s, komut);
          if (fs.existsSync(aday)) return aday;
        }
      }
    }
    return null;
  }
}

function sdkKokDiziniBul() {
  const adaylar = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    '/opt/android-sdk',
    '/usr/lib/android-sdk',
  ].filter(Boolean);
  return adaylar.find((p) => fs.existsSync(p)) || null;
}

function androidJarBul() {
  const sdkKok = sdkKokDiziniBul();
  if (!sdkKok) return null;
  const adaylar = [
    path.join(sdkKok, 'platforms', 'android-34', 'android.jar'),
    path.join(sdkKok, 'platforms', 'android-35', 'android.jar'),
    path.join(sdkKok, 'platforms', 'android-33', 'android.jar'),
  ];
  return adaylar.find((p) => fs.existsSync(p)) || null;
}

function dizinDosyalariTopla(kokDizin, taban = kokDizin) {
  const sonuclar = [];
  if (!fs.existsSync(kokDizin)) return sonuclar;
  for (const giris of fs.readdirSync(kokDizin, { withFileTypes: true })) {
    const tamYol = path.join(kokDizin, giris.name);
    if (giris.isDirectory()) {
      sonuclar.push(...dizinDosyalariTopla(tamYol, taban));
    } else if (giris.isFile()) {
      if (giris.name.toLowerCase().endsWith('.apk')) continue;
      sonuclar.push({
        tamYol,
        goreceliYol: path.relative(taban, tamYol).replace(/\\/g, '/'),
      });
    }
  }
  return sonuclar;
}

function rolIzinleriniGetir(konumIzniGerekliMi) {
  const temelIzinler = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.USE_FULL_SCREEN_INTENT',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.REQUEST_INSTALL_PACKAGES',
  ];
  if (konumIzniGerekliMi) {
    temelIzinler.push(
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.FOREGROUND_SERVICE_LOCATION'
    );
  }
  return temelIzinler;
}

async function nativeSdkIleDerle({ aapt2Yolu, d8Yolu, javacYolu, zipalignYolu, androidJar, kimlikBilgisi }) {
  const gecici = path.join(ANDROID_DIZIN, 'gecici_derleme');
  fs.rmSync(gecici, { recursive: true, force: true });
  fs.mkdirSync(path.join(gecici, 'res_compiled'), { recursive: true });
  fs.mkdirSync(path.join(gecici, 'java_gen'), { recursive: true });
  fs.mkdirSync(path.join(gecici, 'classes'), { recursive: true });
  fs.mkdirSync(path.join(gecici, 'dex'), { recursive: true });

  const resDizini = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'res');
  execFileSync(aapt2Yolu, ['compile', '--dir', resDizini, '-o', path.join(gecici, 'res.zip')], { stdio: 'inherit' });

  const bazApk = path.join(gecici, 'baz.apk');
  execFileSync(
    aapt2Yolu,
    [
      'link',
      '-o',
      bazApk,
      '-I',
      androidJar,
      '--manifest',
      MANIFEST_YOLU,
      '--java',
      path.join(gecici, 'java_gen'),
      '--min-sdk-version',
      String(kimlikBilgisi.minSdk),
      '--target-sdk-version',
      String(kimlikBilgisi.targetSdk),
      '--version-code',
      String(kimlikBilgisi.surumKodu),
      '--version-name',
      kimlikBilgisi.surumAdi,
      '-R',
      path.join(gecici, 'res.zip'),
      '--auto-add-overlay',
    ],
    { stdio: 'inherit' }
  );

  const javaDizini = path.join(ANDROID_DIZIN, 'app', 'src', 'main', 'java');
  const javaDosyalari = [];
  const topla = (d) => {
    for (const g of fs.readdirSync(d, { withFileTypes: true })) {
      const tam = path.join(d, g.name);
      if (g.isDirectory()) topla(tam);
      else if (g.name.endsWith('.java')) javaDosyalari.push(tam);
    }
  };
  topla(javaDizini);
  topla(path.join(gecici, 'java_gen'));

  execFileSync(
    javacYolu,
    [
      '--release',
      '11',
      '-cp',
      androidJar,
      '-d',
      path.join(gecici, 'classes'),
      ...javaDosyalari,
    ],
    { stdio: 'inherit' }
  );

  const classDosyalari = [];
  const classTopla = (d) => {
    for (const g of fs.readdirSync(d, { withFileTypes: true })) {
      const tam = path.join(d, g.name);
      if (g.isDirectory()) classTopla(tam);
      else if (g.name.endsWith('.class')) classDosyalari.push(tam);
    }
  };
  classTopla(path.join(gecici, 'classes'));

  execFileSync(
    d8Yolu,
    ['--lib', androidJar, '--min-api', String(kimlikBilgisi.minSdk), '--output', path.join(gecici, 'dex'), ...classDosyalari],
    { stdio: 'inherit' }
  );

  // Real compiled base APK (AndroidManifest + resources.arsc + res/ + classes.dex)
  // Android 11+ (API 30+) zorunlulugu: resources.arsc ve medya dosyalari sikistirmasiz (STORE) olmalidir
  const zip = await JSZip.loadAsync(fs.readFileSync(bazApk));
  for (const yol of Object.keys(zip.files)) {
    const giris = zip.files[yol];
    if (giris.dir) continue;
    const alt = yol.toLowerCase();
    if (yol === 'resources.arsc' || alt.endsWith('.wav') || alt.endsWith('.png') || alt.endsWith('.jpg')) {
      const veri = await giris.async('nodebuffer');
      zip.file(yol, veri, { compression: 'STORE' });
    }
  }
  zip.file('classes.dex', fs.readFileSync(path.join(gecici, 'dex', 'classes.dex')), {
    compression: 'DEFLATE',
  });

  // Sablonu sakla (SDK bulunmayan ortamlarda yedek olarak kullanilir)
  const sablonTampon = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const sablonDizini = path.join(ANDROID_DIZIN, 'sablon');
  fs.mkdirSync(sablonDizini, { recursive: true });
  fs.writeFileSync(path.join(sablonDizini, kimlikBilgisi.apkDosyaAdi), sablonTampon);

  // dist/ web bundle'ini assets/www/ altina ekle (.apk dosyalari haric)
  const webDosyalari = dizinDosyalariTopla(DIST_DIZIN);
  for (const dosya of webDosyalari) {
    const uzanti = path.extname(dosya.goreceliYol).toLowerCase();
    const sikistirmasiz = ['.png', '.jpg', '.jpeg', '.webp', '.wav', '.mp3', '.ogg'].includes(uzanti);
    zip.file(`assets/www/${dosya.goreceliYol}`, fs.readFileSync(dosya.tamYol), {
      compression: sikistirmasiz ? 'STORE' : 'DEFLATE',
    });
  }

  let birlesikTampon = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  if (zipalignYolu) {
    const hizasiz = path.join(gecici, 'hizasiz.apk');
    const hizali = path.join(gecici, 'hizali.apk');
    fs.writeFileSync(hizasiz, birlesikTampon);
    execFileSync(zipalignYolu, ['-f', '-p', '4', hizasiz, hizali], { stdio: 'inherit' });
    birlesikTampon = fs.readFileSync(hizali);
  }

  fs.rmSync(gecici, { recursive: true, force: true });
  return {
    hamTampon: new Uint8Array(birlesikTampon),
    mod: 'native-android-sdk',
    webDosyaSayisi: webDosyalari.length,
  };
}

function surumBilgileriniSenkronizeEt(kimlikDosyasi) {
  const pkgYolu = path.join(KOK_DIZIN, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgYolu, 'utf8'));
  const parcalar = String(pkg.version || '1.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

  const [hamMajor = 1, minor = 0, patch = 0] = parcalar;
  const etkinMajor = hamMajor > 0 ? hamMajor : 1;
  const surumAdi = `${etkinMajor}.${minor}.${patch}`;
  const hesaplananKodu = etkinMajor * 10000 + minor * 100 + patch;
  const oncekiKodu = Number(kimlikDosyasi.surumKodu || 1);
  const oncekiAdi = String(kimlikDosyasi.surumAdi || '1.0.0');

  const surumKodu =
    oncekiAdi === surumAdi
      ? Math.max(hesaplananKodu, oncekiKodu)
      : Math.max(hesaplananKodu, oncekiKodu + 1);

  if (kimlikDosyasi.surumKodu !== surumKodu || kimlikDosyasi.surumAdi !== surumAdi) {
    kimlikDosyasi.surumKodu = surumKodu;
    kimlikDosyasi.surumAdi = surumAdi;
    fs.writeFileSync(
      path.join(ANDROID_DIZIN, 'uygulama-kimligi.json'),
      `${JSON.stringify(kimlikDosyasi, null, 2)}\n`,
      'utf8'
    );
  }

  const gradleYolu = path.join(ANDROID_DIZIN, 'app', 'build.gradle');
  if (fs.existsSync(gradleYolu)) {
    const gradleMetin = fs
      .readFileSync(gradleYolu, 'utf8')
      .replace(/versionCode\s+\d+/, `versionCode ${surumKodu}`)
      .replace(/versionName\s+"[^"]*"/, `versionName "${surumAdi}"`);
    fs.writeFileSync(gradleYolu, gradleMetin, 'utf8');
  }

  if (fs.existsSync(MANIFEST_YOLU)) {
    const manifestMetin = fs
      .readFileSync(MANIFEST_YOLU, 'utf8')
      .replace(/android:versionCode="\d+"/, `android:versionCode="${surumKodu}"`)
      .replace(/android:versionName="[^"]*"/, `android:versionName="${surumAdi}"`);
    fs.writeFileSync(MANIFEST_YOLU, manifestMetin, 'utf8');
  }

  return { surumKodu, surumAdi };
}

async function calistir() {
  if (!fs.existsSync(DIST_DIZIN)) {
    throw new Error('dist/ klasoru bulunamadi. Once `npm run build` calistirin.');
  }

  // 1. Kimlik bilgisi oku ve package.json sürümüne göre senkronize et
  const kimlikDosyasi = JSON.parse(
    fs.readFileSync(path.join(ANDROID_DIZIN, 'uygulama-kimligi.json'), 'utf8')
  );
  const { surumKodu, surumAdi } = surumBilgileriniSenkronizeEt(kimlikDosyasi);
  const aktifRol = process.env.AFYON_APK_ROL || kimlikDosyasi.aktifRol || 'admin';
  const rolDetay = kimlikDosyasi.roller[aktifRol];
  if (!rolDetay) {
    throw new Error(`Gecersiz APK rol tanimi: ${aktifRol}`);
  }

  const kimlikBilgisi = {
    rol: aktifRol,
    paketKimligi: rolDetay.paketKimligi,
    uygulamaAdi: rolDetay.uygulamaAdi,
    apkDosyaAdi: rolDetay.apkDosyaAdi,
    konumIzniGerekliMi: Boolean(rolDetay.konumIzniGerekliMi),
    surumKodu,
    surumAdi,
    minSdk: Number(kimlikDosyasi.minSdk || 24),
    targetSdk: Number(kimlikBilgisiOrDefault(kimlikDosyasi.targetSdk, 34)),
  };

  // 2. Hazir zil seslerini ve resmi ikonu garantile
  hazirZilSesleriniUret(RAW_DIZIN);
  if (!fs.existsSync(IKON_HEDEF) && fs.existsSync(IKON_KAYNAK)) {
    fs.mkdirSync(path.dirname(IKON_HEDEF), { recursive: true });
    fs.copyFileSync(IKON_KAYNAK, IKON_HEDEF);
  }

  // 3. Keystore / imza anahtarini hazirla
  const imza = await imzaAnahtariniHazirla(ANDROID_DIZIN);

  // 4. Native SDK varsa native derle, yoksa mevcut sablon veya node sablonu ile olustur
  const androidJar = androidJarBul();
  const aapt2Yolu = aracBul('aapt2');
  const d8Yolu = aracBul('d8');
  const javacYolu = aracBul('javac');
  const zipalignYolu = aracBul('zipalign');
  const apksignerYolu = aracBul('apksigner');
  const nativeAraclarTam = Boolean(androidJar && aapt2Yolu && d8Yolu && javacYolu);

  let paket;
  if (nativeAraclarTam) {
    console.log('[APK Derleyici] Android SDK tespit edildi — tam native derleme baslatiliyor...');
    paket = await nativeSdkIleDerle({
      aapt2Yolu,
      d8Yolu,
      javacYolu,
      zipalignYolu,
      androidJar,
      kimlikBilgisi,
    });
  } else {
    const sablonAday1 = path.join(ANDROID_DIZIN, 'sablon', kimlikBilgisi.apkDosyaAdi);
    const sablonAday2 = path.join(ANDROID_DIZIN, 'sablon', 'sablon.apk');
    const seciliSablon = fs.existsSync(sablonAday1) ? sablonAday1 : fs.existsSync(sablonAday2) ? sablonAday2 : null;

    console.log(
      seciliSablon
        ? `[APK Derleyici] Mevcut sablon guncelleniyor: ${path.basename(seciliSablon)}`
        : '[APK Derleyici] Android SDK bulunamadi — Node.js APK paketleyici ile imzali APK uretiliyor...'
    );

    paket = await distVeKaynaklariApkyaylaBirlestir({
      sablonApkYolu: seciliSablon,
      distDizini: DIST_DIZIN,
      rawDizini: RAW_DIZIN,
      ikonYolu: IKON_HEDEF,
      manifestXmlYolu: MANIFEST_YOLU,
      dosyaYollariXmlYolu: DOSYA_YOLLARI_XML,
      kimlikBilgisi,
      izinler: rolIzinleriniGetir(kimlikBilgisi.konumIzniGerekliMi),
    });
  }

  // 5. Ciktiyi android/cikti/ icine yaz ve zipalign uyumlu JAR v1 + APK v2 + v3 imzala (ASLA public/ veya dist/ icine yazma!)
  fs.mkdirSync(CIKTI_DIZIN, { recursive: true });
  const ciktiApkYolu = path.join(CIKTI_DIZIN, kimlikBilgisi.apkDosyaAdi);

  let signedApk;
  let signatureSize = 0;
  let imzaAraci = 'apk_sign_ts';

  if (apksignerYolu && fs.existsSync(imza.keystoreYolu)) {
    const geciciImzasiz = path.join(ANDROID_DIZIN, 'gecici_imzasiz.apk');
    fs.writeFileSync(geciciImzasiz, paket.hamTampon);
    execFileSync(
      apksignerYolu,
      [
        'sign',
        '--ks',
        imza.keystoreYolu,
        '--ks-type',
        'PKCS12',
        '--ks-pass',
        `pass:${imza.storePass}`,
        '--key-pass',
        `pass:${imza.keyPass}`,
        '--ks-key-alias',
        imza.alias,
        '--v1-signing-enabled',
        'true',
        '--v2-signing-enabled',
        'true',
        '--v3-signing-enabled',
        'true',
        '--v4-signing-enabled',
        'false',
        '--out',
        ciktiApkYolu,
        geciciImzasiz,
      ],
      { stdio: 'inherit' }
    );
    fs.rmSync(geciciImzasiz, { force: true });
    signedApk = fs.readFileSync(ciktiApkYolu);
    imzaAraci = 'android-sdk-apksigner';
  } else {
    const signingKey = SigningKey.fromPEM(imza.privateKey, imza.certificate);
    const signer = new ApkSigner({ signingKey, jarKeyName: 'AFYON' });
    const imzaSonucu = await signer.sign(paket.hamTampon);
    signedApk = imzaSonucu.signedApk;
    signatureSize = imzaSonucu.signatureSize;
    fs.writeFileSync(ciktiApkYolu, signedApk);
  }

  // 6. Icinde baska .apk gomulu olmadigini dogrula
  const kontrolZip = await JSZip.loadAsync(signedApk);
  const gomuluApkler = Object.keys(kontrolZip.files).filter((ad) => ad.toLowerCase().endsWith('.apk'));
  if (gomuluApkler.length > 0) {
    throw new Error(`Guvenlik ihlali: APK icinde baska APK bulundu: ${gomuluApkler.join(', ')}`);
  }

  const sha256 = crypto.createHash('sha256').update(signedApk).digest('hex');
  const meta = {
    rol: kimlikBilgisi.rol,
    paketKimligi: kimlikBilgisi.paketKimligi,
    uygulamaAdi: kimlikBilgisi.uygulamaAdi,
    apkDosyaAdi: kimlikBilgisi.apkDosyaAdi,
    surumKodu: kimlikBilgisi.surumKodu,
    surumAdi: kimlikBilgisi.surumAdi,
    githubReleaseTag: process.env.VITE_GITHUB_RELEASE_TAG || null,
    githubReleaseId: process.env.VITE_GITHUB_RELEASE_ID || null,
    minSdk: kimlikBilgisi.minSdk,
    targetSdk: kimlikBilgisi.targetSdk,
    boyutByte: signedApk.length,
    boyutMb: Number((signedApk.length / (1024 * 1024)).toFixed(2)),
    sha256,
    imzaliMi: true,
    imzaAraci,
    imzaYontemleri: ['JAR v1', 'APK Signature Scheme v2', 'APK Signature Scheme v3'],
    imzaBlokBoyutu: signatureSize,
    derlemeModu: paket.mod,
    webDosyaSayisi: paket.webDosyaSayisi,
    gomuluApkSayisi: gomuluApkler.length,
    indirmeYolu: `/api/apk/indir/${kimlikBilgisi.apkDosyaAdi}`,
    olusturmaTarihi: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(CIKTI_DIZIN, 'apk-meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  console.log(`[APK Hazir] ${ciktiApkYolu} (${meta.boyutMb} MB) | Imza: JAR v1 + v2 + v3 (${imzaAraci}) | Gomulu APK: 0`);
}

function kimlikBilgisiOrDefault(deger, varsayilan) {
  return deger !== undefined && deger !== null ? deger : varsayilan;
}

calistir().catch((hata) => {
  console.error('[APK Derleme Hatasi]:', hata);
  process.exit(1);
});
