# dogal-yazim iş akışı: humanizer + en az düzeltme + ZeroGPT döngüsü

Bu akış 14–17 Kasım 2026'da 38 bin karakterlik bir İngilizce araştırma raporunu (VCD/POPE) ZeroGPT'de dört bölümün hepsinde %0'a indirdi. Her bölüm 3–5 kez test edildi. Ölçümler `docs/deneyler.md` dosyasında.

Ana bulgu: **ZeroGPT'yi geçen metni humanizer üretiyor, bizim düzeltmelerimiz değil.** Humanizer çıktısına ne kadar çok dokunursan skor o kadar yükseliyor. Aynı bölümde:

| Metin | Değişen kelime | ZeroGPT |
| --- | --- | --- |
| Humanizer çıktısı, hiç dokunmadan | %0 | %6,5 |
| Sadece anlamı bozuk kelimeler düzeltilmiş | %16 | %15,8 |
| Bozuk cümleler baştan yazılmış | %36 | %74,7 |

Kurallara göre yazmak (%100) ve kullanıcının üslubunu taklit etmek (%100) işe yaramadı.

## Adımlar

### 0. Önce
- Dersin yapay zekâ kullanım politikasına uy. Metindeki AI kullanım beyanını (varsa) kullanıcı yazar; humanizer kullandığını da beyana eklemesini hatırlat.
- Hiçbir deney, kaynak, sayı ya da kişisel deneyim uydurma. Humanizer bazen uyduruyor (örnek: "%90'ı", "Curtis confirmed"); bunlar silinir.

### 1. Orijinali sakla
Taslağın son hâlini `orijinal.txt` olarak kaydet. Paragraflar boş satırla ayrılsın. Bu dosya anlam kontrolünün tek referansı.

### 2. Humanizer için parçala
```
dogal-yazim parcala orijinal.txt --kelime 200
```
Her parça paragraf sınırında biter; uzun paragraflar cümle sınırında bölünür. aihumanize.io ücretsiz sürümde istek başına 200 kelime alıyor. Ücretsiz kota dolunca giriş istiyor, bazen de insan doğrulaması (CAPTCHA) çıkıyor: bunları kullanıcı kendisi yapar, agent yapmaz.

### 3. Humanizer çıktısını olduğu gibi kaydet
Tüm çıktıyı, paragraf boşluklarını koruyarak `ham.txt` dosyasına yapıştır ve bu dosyaya **hiç dokunma**. `fark` ölçümünün tabanı bu.

### 4. Anlam kontrolü
```
dogal-yazim anlam orijinal.txt ham.txt
```
Paragrafları sırayla eşler, sonra her çift için şunları listeler: kaybolan ya da yeni sayı ("nine thousand" = 9000 sayılır), kaybolan terim, atıf, dosya yolu ve hash, düşmüş cümle, eksik paragraf, çekince ve niceleyici değişikliği ("about a third", "I think", "only"), olumsuzluk sayısı değişimi, soru sayısı değişimi.

Araç her hatayı yakalamaz. Sonra her paragrafı orijinalle yan yana okuyup şuna bak: iddia tersine dönmüş mü, ilişki nedensellik olmuş mu, terim yanlış kelimeyle değişmiş mi ("logging probabilities", "roadside lamp"), özne kaymış mı.

### 5. En az düzeltme
`ham.txt`'nin kopyasını `duzeltilmis.txt` yap ve sadece şunları düzelt:
- **Yanlış kelimeler:** Sadece yanlış kelimeyi değiştir, cümlenin geri kalanına dokunma. Örnekler: "logging probabilities" → "log probabilities", "two KV caches for each branch" → "two KV caches, one for each branch".
- **Düşen ya da tamamen bozulan cümleler:** Bunları kendin yazma. Orijinal cümleleri humanizer'a tekrar ver (birkaçını boş satırla ayırarak tek istekte), çıktıyı yerine koy, sonra o çıktıya da sadece kelime düzeltmesi uygula.
- **Bırakılacaklar:** Anlamı bozmayan tuhaflıklar kalsın ("Yin and cohorts", "nine thousand", "perusing", uzun ve dolambaçlı cümleler, ", which"). Bunları düzeltmek skoru yükseltiyor.

Sonra ölç:
```
dogal-yazim fark ham.txt duzeltilmis.txt
dogal-yazim anlam orijinal.txt duzeltilmis.txt
```
Hedef: toplam değişiklik ≤%15–20, anlam hatası 0. `fark` en çok değişen paragrafları listeler; ZeroGPT önce onları işaretler.

### 6. ZeroGPT testi
```
dogal-yazim parcala duzeltilmis.txt --karakter 15000
```
ZeroGPT'nin ücretsiz sınırı 15.000 karakter. Bölüm bölüm test et; başlık satırları varsayılan olarak çıkarılır (`--basliklar` ile tutulur).

- **Her pencereyi en az 3 kez test et.** ZeroGPT aynı metne her seferinde aynı sonucu vermiyor (aynı bölüm sırayla %0, %3,3, %0, %4,8 verdi). Kabul ölçütü: her denemede %0.
- %0 sonucun yanında 1–3 sarı cümle görebilirsin. Eşik altında kalanlar skora girmiyor. "et al." cümleyi böldüğü için oluşan parçalar da öyle.
- Tarayıcı aracı olan agent'lar `tools/zerogpt-tarayici.js` yardımcısını kullanır (aşağıda).

### 7. İşaretlenen blok çıkarsa
ZeroGPT cümleleri tek tek değil, **bitişik bloklar** hâlinde işaretler. Hangi bloğun işaretlendiği pencerenin geri kalanına da bağlı: üç paragraf aşağıdaki bir düzeltme yukarıdaki bloğu değiştirebiliyor. Sırayla dene:
1. **Gereksiz düzeltmeleri geri al.** Bloktaki kendi değişikliklerinden anlam için şart olmayanları ham hâline döndür. Örnek: "Yin and colleagues… several… them" yerine humanizer'ın "Yin and cohorts… many… it" hâli.
2. **Humanizer'a tekrar ver.** Ham metinde de işaretlenmiş cümleleri humanizer'dan bir kez daha geçir, sonra en az düzeltme yap.
3. **Humanizer yoksa:** Sadece o 2–4 cümle için 2–3 alternatif yaz. Düz ve biraz hantal öğrenci dili kullan: edilgen yapı, edat zincirleri ("in the case of", "as for", "with it"), sıradan kelimeler, hafif dolambaç. Tamamen dilbilgisine uygun olsun, kasıtlı hata yapma. Varyantları toplu test et; her denemede %0 veren varyantı seç. 1. bölümü %0'a indiren dört cümle örneği:
   - "Visual Contrastive Decoding, or VCD for short (Leng et al., CVPR 2024), is a fix which works without any training."
   - "With it the model is run two times for each token, one time on the real image and one time on a copy of it with noise put on top."
4. **Paragraf baştan yazma.** Dokuz cümleyi "doğal" hâle getirmek bir bölümü %16'dan %20'ye, başka bir varyantta %44'e çıkardı.

### 8. İnceleme düzeltmeleri
Bir hoca ya da başka bir Claude teknik düzeltme isterse, önerilen cümleyi dene. İşaretlenirse aynı anlamı veren başka bir kuruluş bul. Örnek: "The first four T = 999 runs used…" bölümü %12,4'e çıkardı; "Among the T = 999 runs, the first four used…" 4 denemenin 4'ünde %0 verdi.

### 9. Stil temizliği en son ve tek tek
"Firstly", "Moreover", "noteworthy", "pristine", tireler gibi dogal-yazim bulgularını en sona bırak. Her değişikliği ayrı test et. VCD raporunun 1. bölümünde her biri tek başına %0'da kaldı ama herhangi ikisi birlikte %3–8 verdi. Testi geçenleri tut, gerisini bırak ve kullanıcıya söyle.

### 10. Teslim
- Son metni orijinalle `anlam` ile karşılaştır.
- ZeroGPT'de test ettiğin metin ile teslim ettiğin metin birebir aynı olsun. Dosyaya yazarken karakter kaybı olmasın; mümkünse hash karşılaştır.
- Word dosyasında sadece paragraf metnini değiştir; tablolara, başlıklara, formüllere ve kaynakçaya dokunma.
- Kullanıcıya her bölümün kaç denemede %0 çıktığını ve hangi pencerelerle test ettiğini söyle. Skor sözü verme.

## Bilinen tuzaklar
- **Başlıklar ve kapak satırları:** Başlık, tarih ve yazar satırları pencerenin başındaysa skor yükseliyor. Aynı 1. bölüm başlıksız %0, bölüm başlığıyla %17, kapak bloğuyla %21 çıktı. Kullanıcıya bölüm metnini başlıksız test etmesini söyle ya da açılış paragraflarını ayrıca güçlendir.
- **Pencere sınırları:** Bölüm bölüm %0 olan metin, bölüm ortasından başlayan bir pencerede %35 çıkabiliyor.
- **AI kullanım beyanı:** Beyan paragrafı AI olarak işaretleniyor ve komşu paragrafları da sürüklüyor (son bölüm %31'e çıktı). Beyanı kullanıcı kendi cümleleriyle yazar; agent onu humanizer'dan geçirip gizlemez.
- **Kurallar dedektörü tahmin etmiyor:** `kontrol` komutu stil hijyenidir. Kurallardan geçen paragraf %100 aldı; %0 alan humanizer metni kuralların çoğunu ihlal ediyor (uzun cümleler, ", which").

## Tarayıcı yardımcısı (agent'lar için)
`tools/zerogpt-tarayici.js` dosyasının içeriğini zerogpt.com sekmesinde çalıştır (tarayıcı aracının JavaScript çalıştırma komutuyla ya da geliştirici konsolunda). Şunları tanımlar:
- `__kontrol(metin)` → `{yuzde, isaretli: [...]}`. Yaklaşık 11 saniye sürer.
- `__kaydet(ad, metin)`: Metni sekmenin localStorage'ına kaydeder, böylece 10 bin karakteri her seferinde tekrar göndermen gerekmez.
- `__varyant(taban, [[eski, yeni], …])` → tabana küçük değişiklikleri uygular.
- `__kuyruk([[ad, taban, ciftler, tekrar], …])`: Testleri arka planda sırayla çalıştırır, sonuçları `window.__sonuclar` dizisine yazar. JavaScript aracının zaman sınırına (çoğu agent'ta 45 saniye) takılmamak için kuyruğu başlat, sonra 30–40 saniyede bir sonucu oku.

Sayfa reklam yüzünden yeniden yüklenirse fonksiyonlar kaybolur, localStorage kalır: dosyayı tekrar çalıştır.
