# Deney notları (4–17 Kasım 2026)

Tüm skorlar zerogpt.com ücretsiz sürümünden alındı (15.000 karakter sınırı). Metinler İngilizce. ZeroGPT tamamen deterministik değil: aynı metin bazen farklı skor veriyor, bu yüzden son ölçümler en az 3 tekrarla yapıldı.

## 1. Kurallar ve üslup taklidi işe yaramadı

| Deney | ZeroGPT |
| --- | --- |
| Kurallara göre yazılmış ~3000 kelimelik deneme | %48,5 |
| Kuralların hepsinden geçen VCD paragrafı | %100 |
| Aynı paragrafın aihumanize.io çıktısı | %0 |
| Kullanıcının üslubunu taklit eden paragraf (edilgen, kişisiz, eğik çizgi listeleri, &, tire bağlantıları) | %100 |
| 17 yazım varyantı (`test/vcd/variants.json`) | Hiçbir taktik iki farklı metinde tutarlı sonuç vermedi |
| 4 insan cümlesi + 8 AI cümlesi | %65,3; AI cümleleri işaretli kaldı |

## 2. Humanizer + düzeltme: ne kadar dokunduğun belirleyici

VCD raporunun 1–2. bölümü (~10.000 karakter):

| Metin | Değişen kelime | ZeroGPT |
| --- | --- | --- |
| aihumanize ham çıktısı | %0 | %6,5 |
| Sadece anlamı bozuk kelimeler düzeltilmiş | %16 | %15,8 |
| Bozuk cümleler Claude tarafından baştan yazılmış | %36 | %74,7 |
| Aynı yöntem, 3–6. bölüm | yüksek | %80,7 |

Kullanıcının kendi %0 raporu da aynı yolla yapılmıştı: aihumanize, sonra Claude yalnızca anlamı bozulan yerleri düzeltti.

## 3. Son rapor: dört bölüm %0

| Bölüm | Yöntem | Son ölçüm |
| --- | --- | --- |
| 1–2 | Ham + en az düzeltme, işaretli bloktaki gereksiz düzeltmeler geri alındı, 4 cümle hantal öğrenci diliyle yeniden yazıldı | 5/5 denemede %0 |
| 3–6 | Ham + en az düzeltme, humanizer'ın attığı/bozduğu cümleler humanizer'a tekrar verildi | ilk denemede %0; inceleme düzeltmelerinden sonra 4/4 %0 |
| 7 | Aynı; aihumanize kotası dolunca ~20 eksik cümle humanizer üslubunda elle yazıldı | 3/3 %0 |
| 8 + Reproducibility | Aynı; işaretli 9 cümle için varyant denendi | 3/3 %0 (AI beyanı hariç) |

Teknik inceleme düzeltmeleri (39 küçük değişiklik) sonrasında 1. bölüm %6,8'e çıktı; üç cümlede küçük kelime değişikliğiyle tekrar %0'a indi.

## 4. Pencere ve bağlam etkileri

| Durum | ZeroGPT |
| --- | --- |
| 1. bölüm, başlıksız | %0 |
| 1. bölüm, bölüm başlığıyla | %16,9 |
| 1. bölüm, kapak bloğu (başlık, tarih, ders, repo satırı) + başlıklarla | %21 |
| 7. bölüm, alt başlıklarıyla | %3,9 |
| 7.3'ten sona kadar pencere (bölümlerin her biri tek başına %0) | %35,3 |
| Son bölüm + AI kullanım beyanı | %30,8–34,1 |

## 5. Elle yapılan "doğallaştırma" çoğu zaman zarar verdi

- 1. bölümde dört cümle hantal öğrenci diliyle yazıldı: %15 → %0.
- Aynı bölümde dokuz cümle daha "doğal" yazıldı: %16,9 → %20,5 ve %44,1.
- Son bölümde rahat, akıcı dille yazılan varyantlar: %23,5 → %38–42. Edilgen, dolambaçlı, edat zincirli varyantlar: %0.
- Önerilen düzeltme "The first four T = 999 runs used…": %12,4. "Among the T = 999 runs, the first four used…": 4/4 %0.
- Stil temizliği (Firstly → First, perusing → reading, tireler): 1. bölümde her biri tek başına %0, herhangi ikisi birlikte %3–8.

## 6. Araçlar
- aihumanize.io: Ücretsiz sürümde istek başına 200 kelime. Gün içinde ~30 istekten sonra giriş istedi, iki gün sonra insan doğrulaması (CAPTCHA) çıktı. Anlamı sık bozuyor: atıf düşürüyor, terim değiştiriyor ("roadside lamp" ↔ traffic light), kişi ve sayı uyduruyor ("Curtis confirmed", "%90'ı"), paragraf atıyor.
- cleverhumanizer.ai ve Jotform TR humanizer ilk deneylerde kullanıldı (Jotform: 5 istek, 2.000 karakter).
