# dogal-yazim

İngilizce ve Türkçe metinler için stil denetleyicisi: yasaklı AI kalıpları, Türkçede -mektedir ekleri, üçlü listeler, cümle ritmi ve "yazar izi". Komut satırından, MCP sunucusu olarak ya da bir agent skill'i ile kullanılır. Bağımlılığı yoktur; Node 18+ yeterli.

> **Önemli (14 Kasım 2026):** Bu araç ZeroGPT skorunu tahmin etmez ve kurallarına uymak %0 garanti etmez. Kurallara uyan bir paragraf ZeroGPT'de %100 aldı; aynı paragrafın humanizer çıktısı %0 aldı. 17 varyantlı testte hiçbir yazım kuralı iki farklı metinde tutarlı sonuç vermedi (bkz. [Kalibrasyon](#kalibrasyon)). ZeroGPT'yi geçmenin bulduğumuz tek güvenilir yolu: metni ZeroGPT'de dene, **yalnızca işaretlenen cümleleri** yeniden yaz, tekrar dene.

```
$ npx -y github:mirhanayd/dogal-yazim kontrol odev.txt --dil tr
dogal-yazim · Türkçe · 1005 kelime, 61 cümle, 16 paragraf
SONUÇ: GEÇMEDİ — 6 hata, 9 uyarı
Not: Bu sonuç stil kurallarını ölçer, ZeroGPT skorunu tahmin etmez. …

[HATA] Paragrafta en fazla bir -mektedir — 3 yer  (tr.ekler.mektedir-paragraf)
    paragraf 10, satır 29: [paragrafta 3 -mektedir] "Giderek daha fazla araştırma, yeşil alanlarda…"
…
```

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `dogal-yazim kontrol <dosya> [--dil en\|tr\|auto]` | Metni denetler. Çıkış kodu 0 = GEÇTİ, 1 = GEÇMEDİ. |
| `dogal-yazim kontrol -` | Metni stdin'den okur. |
| `… --json` | Raporu JSON olarak verir (agent ve script için). |
| `… --ayrinti` | Tüm bulguları ve geçen kuralları da listeler. |
| `dogal-yazim kurallar [--dil en\|tr]` | Kuralları yazdırır. |
| `dogal-yazim mcp` | MCP sunucusu olarak çalışır (stdio). |

`npx -y github:mirhanayd/dogal-yazim …` paketi npm'e yayınlamadan doğrudan GitHub'dan çalıştırır. npm'e yayınlarsan (`npm publish`) kısa hâli `npx -y dogal-yazim …` olur.

## Agent'larla kullanım

**MCP sunucusu.** İki araç sunar: `dogal_yazim_kontrol` (metni denetler) ve `dogal_yazim_kurallar` (kuralları verir).

Claude Desktop (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "dogal-yazim": { "command": "npx", "args": ["-y", "github:mirhanayd/dogal-yazim", "mcp"] }
  }
}
```

Claude Code:
```
claude mcp add dogal-yazim -- npx -y github:mirhanayd/dogal-yazim mcp
```

Codex (`~/.codex/config.toml`):
```toml
[mcp_servers.dogal-yazim]
command = "npx"
args = ["-y", "github:mirhanayd/dogal-yazim", "mcp"]
```

**Skill.** `skills/dogal-yazim/SKILL.md` Claude için hazır bir skill: stil kuralları, ardından "ZeroGPT'de dene → işaretlenen cümleleri yeniden yaz" döngüsü. Agent'ın tarayıcısı varsa ZeroGPT'yi kendisi açar; yoksa işaretlenen cümleleri senden ister.

**AGENTS.md.** Codex ya da Claude Code ile çalıştığın projenin köküne kopyala; agent her metinde aynı döngüyü uygular.

## Kalibrasyon

İlk kurallar 4–5 Kasım 2026'daki ZeroGPT testlerinden çıkarıldı (`test/fixtures`, `npm run calibrate`). 14 Kasım'da gerçek bir ödev paragrafı bu modeli çürüttü:

| Metin | ZeroGPT | dogal-yazim (bugünkü sürüm) |
| --- | --- | --- |
| İngilizce AI orijinal | %99.7 | GEÇMEDİ |
| İngilizce, Clever Humanizer sonrası | %26.5 | GEÇMEDİ |
| İngilizce, yalnızca ritim kuralları | %48.5 | GEÇTİ |
| İngilizce, yazar izi + ZeroGPT döngüsü | %0 | GEÇTİ |
| Türkçe AI orijinal | %80 | GEÇMEDİ |
| Türkçe, Jotform humanizer sonrası | %67.6 | GEÇMEDİ |
| Türkçe, kurallar | %6.2 | GEÇTİ |
| Türkçe, yazar izi + ZeroGPT döngüsü | %0 | GEÇTİ |
| VCD paragrafı (kurallarla yazıldı) | **%100** | GEÇTİ |
| VCD paragrafı, aihumanize.io sonrası | **%0** | GEÇMEDİ |

VCD paragrafından 17 varyant üretildi (`test/vcd/variants.json`, `python3 test/vcd/features.py test/vcd/variants.json`):

- Paralel yapıyı ("Backward/Forward/Last") kaldırmak: %100 → %100.
- "made the cut", "had a job:" gibi deyimleri sadeleştirmek: %100 → %100.
- "because" ile gerekçe eklemek: %100 → %100.
- Humanizer'ın tek bir cümlesini koymak: %100 → %59; ilk 4 orijinal + son 3 humanizer cümlesi: %0.
- Daha uzun, açıklayıcı "öğrenci" üslubuyla baştan yazmak: %0. Ama aynı üslup başka bir metinde: %100.

Sonuç: ZeroGPT tek tek kelime ya da kalıplara değil, metnin bütününe bakan kapalı bir sınıflandırıcı; aynı yazım taktiği bir metinde işe yarıyor, ötekinde yaramıyor. Önceki %0 sonuçların hepsi ZeroGPT ile cümle cümle döngü kurularak alındı, kurallar tek başına yetmedi.

## Sınırlar

- Araç ZeroGPT'nin skorunu tahmin etmez. GEÇTİ, "stil kurallarına uyuyor" demektir, "ZeroGPT'yi geçer" değil.
- Humanizer'lar skoru düşürürken anlamı da bozabiliyor: aihumanize.io, VCD paragrafında yöntem açıklamasını üç yerde değiştirdi. Çıktıyı her zaman kaynakla karşılaştır.
- Kalibrasyon az sayıda metne ve ZeroGPT'nin bugünkü sürümüne dayanıyor. Başka dedektörler ya da sonraki sürümler farklı sonuç verebilir.
- "Yazar izi" tespiti sezgiseldir (birinci şahıs, görüş sözcükleri, soru, benzetme vb.); kaba bir göstergedir.
- Uydurma deneyim ya da kaynak eklemek bu aracın amacı değildir. Ders ödevlerinde dersin yapay zekâ kullanım kuralına uy.

## Geliştirme

```
npm test            # 12 regresyon testi
npm run calibrate   # test metinleri ve ZeroGPT skorları yan yana
```

Lisans: MIT
