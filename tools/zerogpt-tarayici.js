// dogal-yazim · ZeroGPT tarayıcı yardımcısı
// zerogpt.com sekmesinde çalıştır (agent'ın JavaScript aracıyla ya da geliştirici konsolunda).
// Sadece sayfadaki formu doldurur ve "Detect Text" düğmesine basar; giriş, CAPTCHA ya da
// ücretli özelliklerle ilgisi yoktur. ZeroGPT ücretsiz sınırı: 15.000 karakter.

(() => {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

  /** Metni test eder: {yuzde: "0%", isaretli: [cümleler]} */
  window.__kontrol = async (metin) => {
    const ta = document.querySelector('textarea');
    if (!ta) throw new Error('textarea yok: zerogpt.com ana sayfasında mısın?');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(ta, metin);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.dispatchEvent(new Event('change', { bubbles: true }));
    await bekle(500);
    const btn = [...document.querySelectorAll('button')].find((b) => /Detect Text/i.test(b.innerText));
    if (!btn) throw new Error('"Detect Text" düğmesi bulunamadı');
    btn.click();
    await bekle(10000);
    const skor = [...document.querySelectorAll('*')].map((e) => (e.innerText || '').trim()).find((t) => /^[\d.]+%\s*\n?\s*AI GPT/.test(t));
    const isaretli = [...document.querySelectorAll('span,mark')]
      .filter((e) => getComputedStyle(e).backgroundColor === 'rgb(255, 255, 0)' && e.children.length === 0)
      .map((e) => e.innerText.trim()).filter(Boolean);
    return { yuzde: skor ? skor.split('\n')[0] : null, isaretli };
  };

  /** Metni sekmede saklar; sonraki testlerde yalnızca küçük değişiklikleri gönderirsin. */
  window.__kaydet = (ad, metin) => { localStorage.setItem('dy:' + ad, metin); return metin.length; };
  window.__oku = (ad) => localStorage.getItem('dy:' + ad);

  /** Kayıtlı tabana [[eski, yeni], …] değişikliklerini uygular. Her "eski" metinde bir kez geçmeli. */
  window.__varyant = (taban, ciftler = []) => {
    let t = window.__oku(taban);
    if (t == null) throw new Error('kayıtlı taban yok: ' + taban);
    for (const [eski, yeni] of ciftler) {
      const n = t.split(eski).length - 1;
      if (n !== 1) throw new Error(`"${eski.slice(0, 50)}" metinde ${n} kez geçiyor (1 olmalı)`);
      t = t.replace(eski, yeni);
    }
    return t;
  };

  /** Basit özet: aynı metnin sekmede ve elindeki dosyada aynı olduğunu doğrulamak için. */
  window.__ozet = (ad) => { const t = window.__oku(ad) || ''; let x = 0; for (const c of t) x = (x * 31 + c.codePointAt(0)) >>> 0; return [t.length, x]; };

  /**
   * Testleri arka planda sırayla çalıştırır.
   * isler: [[ad, taban, ciftler, tekrar], …]  (tekrar varsayılan 1; ZeroGPT kararsız olduğu için 3 önerilir)
   * Sonuç: window.__sonuclar, durum: window.__durum ('calisiyor' | 'bitti')
   */
  window.__kuyruk = (isler) => {
    window.__sonuclar = []; window.__durum = 'calisiyor';
    (async () => {
      for (const [ad, taban, ciftler, tekrar = 1] of isler) {
        try {
          const t = window.__varyant(taban, ciftler || []);
          window.__kaydet(ad, t);
          const skorlar = []; let son = [];
          for (let i = 0; i < tekrar; i++) { const r = await window.__kontrol(t); skorlar.push(r.yuzde); son = r.isaretli; }
          window.__sonuclar.push({ ad, skorlar, isaretli: son.map((s) => s.slice(0, 70)) });
        } catch (e) { window.__sonuclar.push({ ad, hata: String(e) }); }
      }
      window.__durum = 'bitti';
    })();
    return `${isler.length} iş kuyrukta`;
  };

  return 'dogal-yazim ZeroGPT yardımcısı hazır: __kontrol, __kaydet, __oku, __varyant, __ozet, __kuyruk';
})();
