# Türkçe yazım kuralları (dogal-yazim)

Bu kurallar yaygın AI kalıplarını temizler ama ZeroGPT'yi tahmin ETMEZ (tüm kurallara uyan bir paragraf %100 aldı). %0 için humanizer iş akışını kullan: `rules/akis.md` (`dogal-yazim akis`). Bu kurallar ilk taslak için ve en sondaki, her değişiklikten sonra test edilen temizlik için.
Köşeli parantezdeki kimlikler aracın çıktısıyla aynıdır.

## 1. Yazar izi
Doğrulamada kurallara uyan Türkçe örnek %6.2 aldı; yalnızca girişteki iki çıplak istatistik cümlesi işaretlendi. Onlara ses eklenince %0 oldu.

- İstatistiği asla çıplak verme. Duyulan geçmiş (-mış) ya da kaynağa mesafe kullan: "Bir rakam beni epey şaşırttı: 1900'de her sekiz kişiden yalnızca biri kentte yaşıyormuş. BM'ye bakılırsa 2050'de bu oran yüzde 70'e dayanacak." [tr.yazar-izi.istatistik]
- Bir paragrafta art arda 4 ya da daha fazla çıplak bilgi cümlesi olmasın. Yazar izi şunlardan biri: ben/biz, -ımız/-imiz, birinci şahıs fiil (-yoruz, -dık, -malıyız), cümle sonunda -mış, görüş sözcüğü (bence, bana göre, sanırım, aslında, açıkçası, belki, zaten, yine de, yani, bu yüzden, bakılırsa), soru, benzetme (sanki, tıpkı, adeta). [tr.yazar-izi]
- Görüş ve "biz" kullan: "Bana göre…", "dikkatli olmalıyız", "kentlerimiz". [tr.ses.biz]
- Mekanizmayı ders kitabı gibi anlatma; benzetme ya da gündelik dil kullan.
- Uydurma deneyim ekleme. Gerçek bir gözlem yoksa görüş, soru ya da benzetme kullan.

## 2. Fiil ekleri ve cümle sonları
- -mektedir / -maktadır ile biten cümle toplamın en fazla %10'u; bir paragrafta en fazla bir. [tr.ekler.mektedir-oran, tr.ekler.mektedir-paragraf]
- -ebilmektedir / -abilmektedir yasak; "-ebilir" yaz. [tr.ekler.ebilmektedir]
- Aynı ekle biten üç ardışık cümle yasak (geçmiş zaman anlatımı hariç); -dır ya da -mektedir ile biten iki ardışık cümle yasak. Sonları karıştır: geniş zaman (-ir/-ar), -iyor, geçmiş (-dı/-mıştır), isim cümlesi, -malı. [tr.ekler.ayni-son]
- Paragrafta en fazla iki "-dır" sonu; akademik metinde -dır'ı tamamen atma. [tr.ekler.dir]

## 3. Cümle ritmi
- Yalnızca uyarı: ortalama cümle 8–14 kelime. Kesin kural: hiçbir cümle 22 kelimeyi geçmesin. [tr.ritim.ortalama, tr.ritim.uzun]
- Yalnızca uyarı: kısa cümleler çeşitlilik sağlar. [tr.ritim.kisa-oran, tr.ritim.kisa-paragraf]
- Paragrafta en fazla bir noktalı virgül. [tr.ritim.noktali-virgul]
- Üçlü liste ("A, B ve C") yasak; en fazla iki öğe. [tr.ritim.uclu-liste]
- Bir cümlede en fazla bir sıfat-fiil yan cümlesi (-en/-an, -dığı/-acağı). [tr.ritim.sifat-fiil]

## 4. Yasaklı kalıplar (sıfır tolerans) [tr.kalip.yasakli]
Bu bağlamda, Bununla birlikte, Bunun yanı sıra, Dolayısıyla, Sonuç olarak, Buna karşılık, Öte yandan, cümle başında Ayrıca;
… rol oynamaktadır, önem taşımaktadır, önem arz etmektedir, kritik bir hâl;
ortaya koymaktadır, ele alınacaktır, değerlendirilecektir, göz önünde bulundurulduğunda, söz konusu;
Günümüzde, Son yıllarda giderek…, insanlık tarihinin…;
yalnızca/sadece … değil, aynı zamanda; … ifade eden geniş bir kavram; … kapsamaktadır.
Yerine: Ama, Bu yüzden, Yine de, ya da bağlaçsız; somut fiil ("yardımcı olur", "gösteriyor").

## 5. Edilgen ve özne
- "tarafından" yasak: "Kaplan tarafından geliştirilen" yerine "Kaplan'ın geliştirdiği". [tr.edilgen.tarafindan]
- -ılmakta / -ilmekte / -ilmiştir edilgeni paragrafta en fazla bir. [tr.edilgen.yogunluk]

## 6. İçerik ve yazım (TDK)
- Her paragrafta somut bir öğe: sayı, yıl, yer, kişi ya da çalışma adı; metinde en az bir yerel örnek (Türkiye, KKTC). [tr.ses.somut]
- Kesme işareti ve tırnak tek tip (düz ' " ya da kıvrık ’ “, karıştırma). [tr.yazim.tirnak]
- Özel adlara gelen ekler kesmeyle: Ulrich'in, Birleşmiş Milletler'in. Bağlaç olan de/da ve ki ayrı yazılır.
- Düzeltme işareti TDK'ye uygun ve tutarlı: dâhil, mekân, hâl. [tr.yazim.dahil]
- Yüzde tek biçimde: "%70" ya da "yüzde 70". [tr.yazim.yuzde]
- Akademik tonu koru: terimleri gündelik karşılığına indirme.

## Asla
- Skoru düşürmek için kasıtlı noktalama hatası ya da yüklemsiz cümle.
- İddianın gücünü değiştirmek: ilişki nedensellik değildir ("ilişkilendirilmektedir" ≠ "artırır"); çekince korunur, sayılar aynen kalır.
