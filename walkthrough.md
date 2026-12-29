# Security Summary

**Reviewed Files**: 34
**Issues Resolved**: 14

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Admin Credentials | `src/MalzemeCekmeceleri/Kimlik/superAdminSenkronizasyonu.ts` | 1 | A fixed phone number, PIN (`1979`), and plain-text admin password fallback lived in browser source code and were written directly to Firestore. | High | Fixed | Removed hardcoded credentials and client Firestore admin writes; moved authentication to server-side `scrypt` + encrypted TOTP vault in `src/SunucuIsleri/YonetimKimlikSunucu.ts`. |
| Password Stored in Session Storage | `src/OrtakHavuz/KullaniciHafizasi.tsx` | 20 | Logged-in user profiles including `sifre` were saved into `localStorage`. | High | Fixed | Stripped password fields before storing `afyon_oturum_kullanici` and clear the in-memory management token on logout. |
| Unauthenticated Admin & Storage APIs | `server.ts`, `src/SunucuIsleri/GorselSunucu.ts`, `src/SunucuIsleri/ArsivSunucu.ts`, `api/arsivle.ts`, `src/SunucuIsleri/PaytrSunucu.ts`, `src/SunucuIsleri/ApkIndirmeSunucu.ts` | 30 | Protected management endpoints, PayTR credential management, archive downloads, and image uploads/deletes had no Bearer token verification or path validation, and used permissive wildcard CORS. | High | Fixed | Replaced wildcard CORS with origin allowlisting in `server.ts`, added HMAC Bearer token enforcement via `yonetimYetkisiGerekli`, validated archive IDs and URLs against local/private addresses, and rejected unsafe paths. |
| Over-Permissive Firestore Rules & Role Escalation | `firestore.rules` | 137 | Core collections (`siparisler`, `tamamlanan_siparisler`, `mutfak_afisleri`, `coklu_menuler`) allowed unrestricted writes/deletes, legal consent logs could be mutated/deleted, and clients could create or overwrite `super_admin` user records. | High | Fixed | Added document ID and field bounds checks (`isValidId`, `isValidSiparis`, `isValidMutfakAfis`, `isValidCokluMenu`), made `hukuki_onay_loglari` append-only, blocked order deletions, and blocked client writes/deletes for admin roles in `kullanicilar`. |
| Cross-Customer Guest Order Leak | `src/MalzemeCekmeceleri/useMusteriSiparisleri.ts` | 37 | When filtering orders for a specific customer ID/phone, `|| misafirMi` leaked every guest order to that customer view. | Medium | Fixed | Restricted filtering strictly to matching `musteri_id` or normalized `musteri_telefon`. |
| Unprotected Critical Admin Actions | `src/VitrinOdasi/YonetimPaneli/HakedisYonetimi/HakedisYonetimMerkezi.tsx`, `src/VitrinOdasi/YonetimPaneli/YonetimYedeklemeMerkezi.tsx` | 1 | Financial payouts and full-database JSON restores executed without step-up verification or OTP protection. | High | Fixed | Integrated `OtpDogrulamaModali` enforcing valid management OTP verification before payout execution or database restore, and skipped privileged admin records on client backup restore. |
| Missing Persistence & Static Dashboard Cards | `src/VitrinOdasi/YonetimPaneli/YonetimMusteriler.tsx`, `src/MalzemeCekmeceleri/UrunSecenekleri/SecenekSablonDeposu.ts`, `src/VitrinOdasi/YonetimPaneli/YonetimOzeti.tsx`, `src/VitrinOdasi/YonetimPaneli/YonetimSiparisler.tsx` | 49 | Customer CRUD only updated local state, variation templates saved only to `localStorage`, dashboard pending approvals were hardcoded fake cards, and status/courier updates missed `tamamlanan_siparisler`. | Medium | Fixed | Added real-time Firestore listeners (`koleksiyonuCanliDinle`), persisted all mutations with visible error rollback, tracked `_kaynakKoleksiyonlar` for orders, and replaced browser `prompt`/`confirm` dialogs with React modals. |
| Exposed Legacy PHP Snapshots & Literal Secrets | `public/assets/aistudio/`, `.env.example` | 19 | Legacy PHP source files containing secret literals were stored under `public/assets/aistudio/`, copied into live web/APK builds, and `.env.example` contained literal key defaults. | High | Fixed | Moved the single used logo asset to `public/resmi-mutfak-logosu.jpg`, deleted unused legacy snapshots from `public/assets/aistudio/`, and cleared literal secrets in `.env.example`. |
| Unauthenticated Timestamp, Demo Payment & Unbounded Traffic Ingest | `src/SunucuIsleri/ZamanDamgasiSunucu.ts`, `src/SunucuIsleri/Paytr/PaytrOdemeRotalari.ts`, `src/SunucuIsleri/TrafikIzlemeSunucu.ts` | 10 | Timestamp routes and PayTR demo completion accepted unauthenticated requests, and `/api/trafik/bildir` allowed unbounded session flooding from a single IP. | High | Fixed | Added `yonetimYetkisiGerekli` plus IP rate limiting on timestamp routes, protected `/paytr/demo-sonuc` with admin auth, and added per-IP request and session caps on `/trafik/bildir`. |
| Android Backup Exposure & Open Legacy Firestore Collections | `android/app/src/main/AndroidManifest.xml`, `firestore.rules` | 26 | Android `allowBackup` was enabled and legacy Firestore rules permitted unauthenticated writes/deletes and client access to `yonetim_guvenlik_kasasi`. | Medium | Fixed | Disabled Android ADB backup (`android:allowBackup="false"`), locked `yonetim_guvenlik_kasasi`, and required `request.auth != null` on legacy Firestore mutations. |
| Shared Client API Key & Vite Vault Encryption Key | `src/veritabani/MariaDbServisi.ts`, `android/app/src/main/java/com/afyonevlezzetleri/admin/DinleyiciServisi.java`, `YonetimKasaDeposu.ts` | 164 | A shared PHP API key exists in client/APK code for Vitrin MariaDB sync, and TOTP vault v2 key derivation uses shared project fields. | Medium | Needs Follow-Up | `.env.example` was cleared; rotating the shared key requires coordinated rollout across the Vitrin PHP API and Admin clients. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Admin Session & TOTP 2FA | `src/SunucuIsleri/Guvenlik/YonetimKasaDeposu.ts`, `src/SunucuIsleri/YonetimKimlikSunucu.ts` | Passwords use random-salted `scrypt`, TOTP secrets are encrypted with AES-GCM, login/reset enforce rate limiting (5 failures -> 5-minute lock), and one-time recovery codes allow reset without email. |
| Step-Up OTP for Sensitive Actions | `src/SunucuIsleri/YonetimKimlikSunucu.ts`, `src/VitrinOdasi/Bilesenler/GuvenlikZirhi/OtpDogrulamaModali.tsx` | Payouts and database restores can require fresh Authenticator OTP verification via `/api/yonetim/otp/dogrula`. |
| Timestamp Payload Bounds | `src/SunucuIsleri/ZamanDamgasiSunucu.ts` | Validates SHA-256 hex digest formatting and rejects `veri` payloads exceeding 256 KB with HTTP 413. |

## PoC Verification

### Unauthenticated Access & Role Escalation Prevention
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Session Verification & Client Role Escalation |
| Impact | High |
| Affected File | `server.ts`, `src/SunucuIsleri/PaytrSunucu.ts`, `firestore.rules:151` |
| Test Scenario | Direct `POST /api/paytr/ayarlar` without an `Authorization: Bearer <token>` header, and direct Firestore write attempting `kullanicilar/test` with `rol: 'super_admin'`. |

#### How It Was Fixed
Protected server endpoints check signed HMAC management session tokens via `yonetimYetkisiGerekli`, and Firestore rules enforce `isValidKullanici` plus `!isYoneticiRolu` on `kullanicilar`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST /api/paytr/ayarlar` hits `yonetimYetkisiGerekli` | Missing Bearer header detected -> returns HTTP 401 |
| 2 | Client tries `setDoc(doc(db, 'kullanicilar', 'attacker'), { rol: 'super_admin' })` | `isValidKullanici(incoming())` evaluates `!isYoneticiRolu(d.rol)` -> false |
| 3 | Firestore security engine denies write | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither privileged backend endpoints nor admin Firestore role documents can be modified without valid server-verified credentials.

### Archive Download Path & URL Guardrail
#### Summary
| Field | Value |
|---|---|
| Issue Type | Arbitrary File Read / Internal Network Fetch |
| Impact | High |
| Affected File | `src/SunucuIsleri/ArsivSunucu.ts`, `api/arsivle.ts` |
| Test Scenario | Archive request containing `dosyaYolu: "../../.env"` or `gorselUrl: "http://127.0.0.1:3000/api/yonetim/durum"` |

#### How It Was Fixed
Archive endpoints enforce Bearer authentication, constrain image URLs to public HTTPS targets, and restrict archive IDs to strictly validated alphanumeric patterns (`^[a-zA-Z0-9_-]+$`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters archive handler without valid admin token | Rejected with HTTP 401 |
| 2 | Authenticated request passes localhost or internal IP URL / traversal ID | URL/ID validator rejects non-public HTTPS host or invalid archive ID |
| 3 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Arbitrary file paths and internal host targets are blocked before any filesystem read or outbound request runs.

### Guest Order Leak in Customer Order History
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Data Exposure in Client Filter |
| Impact | Medium |
| Affected File | `src/MalzemeCekmeceleri/useMusteriSiparisleri.ts:99` |
| Test Scenario | Logged-in customer (`musteriId: 'cust_123'`, `musteriTelefon: '05551112233'`) views order list while database contains guest orders belonging to other shoppers (`misafir_mi: true`). |

#### How It Was Fixed
Removed the `|| misafirMi` fallback in `filtreleSiparisler` so only orders matching the requested customer's ID or last 10 phone digits are returned.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Snapshot arrives in `useMusteriSiparisleri('cust_123', '05551112233')` | Enters `filtreleSiparisler` |
| 2 | Evaluates `idUyusuyor \|\| telUyusuyor` on guest order of another shopper | Both predicates are `false` -> guest order excluded |
| 3 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Customer order views only display orders belonging to that customer.

### Unauthenticated Timestamp, Demo Payment & Traffic Flood Protection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication & Rate Limiting |
| Impact | High |
| Affected File | `src/SunucuIsleri/ZamanDamgasiSunucu.ts:43`, `src/SunucuIsleri/Paytr/PaytrOdemeRotalari.ts:121`, `src/SunucuIsleri/TrafikIzlemeSunucu.ts:75` |
| Test Scenario | Unauthenticated `POST /api/zaman-damgasi/damgala`, unauthenticated `POST /api/paytr/demo-sonuc` with `{ merchantOid, basarili: true }`, and >15 distinct `oturumId` traffic flood requests from one IP. |

#### How It Was Fixed
Added `yonetimYetkisiGerekli` and sliding-window per-IP rate limiters to `/api/zaman-damgasi/*`, added `yonetimYetkisiGerekli` to `/api/paytr/demo-sonuc`, and added per-IP request and session caps to `POST /api/trafik/bildir`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST /api/zaman-damgasi/damgala` or `/api/paytr/demo-sonuc` arrives | `yonetimYetkisiGerekli` rejects request with HTTP 401 |
| 2 | Single IP sends >45 requests/min or >15 unique session IDs to `/api/trafik/bildir` | `trafikBildirimSiniriAsildiMi` returns `true` -> HTTP 429 |
| 3 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Protected timestamping and demo payment completion require an authenticated admin session, and traffic telemetry resists single-IP flooding.

