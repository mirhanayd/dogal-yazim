# dogal-yazim

Humanizer çıktısını anlamı bozmadan ZeroGPT'de %0'a taşımak için iş akışı ve araçlar. İngilizce ve Türkçe metinlerde çalışır. Komut satırından, MCP sunucusu olarak ya da bir agent skill'iyle kullanılır. Bağımlılığı yok, Node 18+ yeterli.

Bu sürüm (0.3) 38 bin karakterlik bir araştırma raporunun dört bölümünü de ZeroGPT'de %0'a indiren yöntemi kodluyor. Her bölüm 3–5 kez test edildi. Ölçümler [docs/deneyler.md](docs/deneyler.md) dosyasında.

## Ne öğrendik

Bu raporda tek güvenilir yol şu oldu: **metni humanizer yazar, sen yalnızca yanlış kelimeleri düzeltirsin, sonucu ZeroGPT'de defalarca test edersin.**

| Aynı bölüm | Değişen kelime | ZeroGPT |
| --- | --- | --- |
| aihumanize çıktısı, dokunulmadan | %0 | %6,5 |
| Sadece anlamı bozuk kelimeler düzeltilmiş | %16 | %15,8 |
| Bozuk cümleler Claude tarafından baştan yazılmış | %36 | %74,7 |

Kurallara göre yazılmış paragraf %100 aldı, kullanıcının üslubunu taklit eden paragraf da %100. Humanizer'lar ise anlamı bozuyor: atıf düşürüyor, terimleri değiştiriyor, sayı ve kişi uyduruyor, paragraf atıyor. Araçlar bu ikisinin arasını kapatmak için var.

## İş akışı

```
dogal-yazim parcala orijinal.txt --kelime 200        # 1. humanizer için ≤200 kelimelik parçalar
#    parçaları humanizer'dan geçir → ham.txt (hiç dokunma), kopyası → duzeltilmis.txt
dogal-yazim anlam orijinal.txt ham.txt               # 2. bozulan sayı, terim, atıf, cümle, çekince
#    duzeltilmis.txt'de yalnızca yanlış kelimeleri düzelt; düşen cümleleri humanizer'a tekrar ver
dogal-yazim fark ham.txt duzeltilmis.txt             # 3. ne kadar dokundun (hedef ≤%15–20)
dogal-yazim anlam orijinal.txt duzeltilmis.txt       # 4. anlam hatası kalmasın
dogal-yazim parcala duzeltilmis.txt --karakter 15000 # 5. ZeroGPT pencereleri; her birini 3 kez test et
dogal-yazim ozet duzeltilmis.txt                     # 6. test ettiğin metinle teslim ettiğin aynı mı
```

Tamamı, işaretli blokla ne yapılacağı ve bilinen tuzaklar (başlıklar, pencere sınırları, AI beyanı, ZeroGPT'nin kararsızlığı): `dogal-yazim akis` ya da [rules/akis.md](rules/akis.md).

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `akis` | İş akışını ve tuzakları yazdırır. |
| `parcala <dosya> --kelime N` | Humanizer için paragraf sınırında ≤N kelimelik parçalar. Uzun paragraflar cümle sınırında bölünür. |
| `parcala <dosya> --karakter N` | ZeroGPT pencereleri (ücretsiz sınır 15000). Başlık satırları çıkarılır, `--basliklar` ile kalır. |
| `anlam <orijinal> <yeni>` | Paragrafları eşler; kaybolan/uydurulmuş sayılar ("nine thousand" = 9000), kaybolan terim, atıf, dosya yolu ve hash, düşmüş cümle ve paragraf, çekince, niceleyici, olumsuzluk ve soru değişiklikleri. Çıkış 1 = anlam hatası var. |
| `fark <ham> <duzeltilmis>` | Değişen kelime oranı, toplam ve paragraf paragraf. Çıkış 1 = %25'ten fazla. |
| `ozet <dosya>` | `tools/zerogpt-tarayici.js` içindeki `__ozet()` ile aynı parmak izi. |
| `kontrol <dosya> [--dil en\|tr]` | Stil kuralları (yasaklı kalıplar, -mektedir, ritim). ZeroGPT'yi tahmin etmez. |
| `kurallar [--dil en\|tr]` | Stil kurallarını yazdırır. |
| `mcp` | MCP sunucusu (stdio). |

Her komut `--json` alır. Dosya yerine `-` verirsen stdin'den okur. `npx -y github:mirhanayd/dogal-yazim <komut> …` npm'e yayınlamadan doğrudan GitHub'dan çalışır.

## Agent'larla kullanım

**MCP sunucusu** altı araç sunar: `dogal_yazim_akis`, `dogal_yazim_parcala`, `dogal_yazim_anlam`, `dogal_yazim_fark`, `dogal_yazim_kontrol`, `dogal_yazim_kurallar`.

Claude Code:
```
claude mcp add dogal-yazim -- npx -y github:mirhanayd/dogal-yazim mcp
```

Claude Desktop (`claude_desktop_config.json`):
```json
{ "mcpServers": { "dogal-yazim": { "command": "npx", "args": ["-y", "github:mirhanayd/dogal-yazim", "mcp"] } } }
```

Codex (`~/.codex/config.toml`):
```toml
[mcp_servers.dogal-yazim]
command = "npx"
args = ["-y", "github:mirhanayd/dogal-yazim", "mcp"]
```

**Skill.** `skills/dogal-yazim/SKILL.md`: Claude için hazır skill. **AGENTS.md**: Codex ya da Claude Code ile çalıştığın projenin köküne kopyala.

**Tarayıcı yardımcısı.** `tools/zerogpt-tarayici.js` dosyasını zerogpt.com sekmesinde çalıştır (agent'ın JavaScript aracıyla ya da konsolda). Metni sekmede saklar, küçük değişiklik varyantlarını kuyrukta tekrar tekrar test eder ve sonuçları `window.__sonuclar` dizisine yazar. Ayrıntı `rules/akis.md` dosyasının sonunda.

## Sınırlar

- Skor sözü verilemez. ZeroGPT aynı metne farklı zamanlarda farklı skor verebiliyor (aynı bölüm %0, %3,3, %0, %4,8). Başka dedektörler (Turnitin, GPTZero) test edilmedi.
- Sonuç pencereye bağlı: Bölüm bölüm %0 olan metin başlıklarla ya da bölüm ortasından başlayan bir pencerede %17–35 çıkabildi.
- `anlam` sezgisel çalışır. Tersine dönen iddiaları, değişen özneyi ve nedenselliğe dönen ilişkileri her zaman yakalamaz; paragrafları orijinalle yan yana oku.
- Humanizer siteleri kota, giriş ve CAPTCHA koyar. Bunları kullanıcı kendisi geçer, agent'lar geçmez.
- Uydurma deney, kaynak ya da deneyim eklemek bu aracın amacı değil. Ders ödevlerinde dersin yapay zekâ kullanım kuralına uy; AI ve humanizer kullanımını beyan et.

## Geliştirme

```
npm test            # 21 regresyon testi
npm run calibrate   # eski stil kalibrasyonu: test metinleri ve ZeroGPT skorları yan yana
```

`test/vcd/` ve `test/calibration.json`: 4–14 Kasım stil deneylerinin verisi.

Lisans: MIT
