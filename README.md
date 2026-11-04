# dogal-yazim

İngilizce ve Türkçe metinler için doğal yazım denetleyicisi. Metni, ZeroGPT testlerinde skoru düşürdüğü ölçülen kurallara göre kontrol eder: cümle ritmi, yasaklı AI kalıpları, Türkçede -mektedir ekleri ve "yazar izi". Komut satırından, MCP sunucusu olarak ya da bir agent skill'i ile kullanılır. Bağımlılığı yoktur; Node 18+ yeterli.

```
$ npx -y github:mirhanayd/dogal-yazim kontrol odev.txt --dil tr
dogal-yazim · Türkçe · 1005 kelime, 61 cümle, 16 paragraf
SONUÇ: GEÇMEDİ — 10 hata, 5 uyarı

[HATA] Ortalama cümle uzunluğu 8–14 kelime — ortalama 16.5 kelime  (tr.ritim.ortalama)
[HATA] İstatistikler çıplak değil … — 2 yer  (tr.yazar-izi.istatistik)
    paragraf 1, satır 5: [istatistik yazar izi olmadan verilmiş] "1900 yılında her sekiz kişiden…"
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

**Skill.** `skills/dogal-yazim/SKILL.md` Claude için hazır bir skill: kuralları ve "yaz → kontrol et → düzelt" döngüsünü içerir. Araç yoksa elle kontrol listesine döner.

**AGENTS.md.** Codex ya da Claude Code ile çalıştığın projenin köküne kopyala; agent her metinde aynı döngüyü uygular.

## Kalibrasyon

Kural eşikleri 4–5 Kasım 2026'daki ZeroGPT testlerine göre ayarlandı (`test/fixtures`, `npm run calibrate`):

| Metin | ZeroGPT | dogal-yazim |
| --- | --- | --- |
| İngilizce AI orijinal | %99.7 | GEÇMEDİ |
| İngilizce, Clever Humanizer sonrası | %26.5 | GEÇMEDİ |
| İngilizce, yalnızca ritim kuralları | %48.5 | GEÇMEDİ |
| İngilizce, yazar izi eklenmiş | %0 | GEÇTİ |
| Türkçe AI orijinal | %80 | GEÇMEDİ |
| Türkçe, Jotform humanizer sonrası | %67.6 | GEÇMEDİ |
| Türkçe, kurallar (çıplak istatistik kalmış) | %6.2 | GEÇMEDİ |
| Türkçe, yazar izi eklenmiş | %0 | GEÇTİ |

Türkçe kurallar örneğinde araç, ZeroGPT'nin işaretlediği iki cümlenin ikisini de, fazladan cümle işaretlemeden yakaladı; İngilizce örnekte 11 cümlenin 7'sini yakaladı.

## Sınırlar

- Araç ZeroGPT'nin skorunu tahmin etmez; testlerde skoru düşürdüğü ölçülen kurallara uyulup uyulmadığını kontrol eder. Son kontrol yine ZeroGPT'dedir.
- Kalibrasyon az sayıda metne ve ZeroGPT'nin bugünkü sürümüne dayanıyor. Başka dedektörler ya da sonraki sürümler farklı sonuç verebilir.
- "Yazar izi" tespiti sezgiseldir (birinci şahıs, görüş sözcükleri, soru, benzetme vb.); kaba bir göstergedir.
- Uydurma deneyim ya da kaynak eklemek bu aracın amacı değildir. Ders ödevlerinde dersin yapay zekâ kullanım kuralına uy.

## Geliştirme

```
npm test            # 14 regresyon testi
npm run calibrate   # test metinleri ve ZeroGPT skorları yan yana
```

Lisans: MIT
