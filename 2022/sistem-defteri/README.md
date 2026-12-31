# Ergin Kaplan Sistem Defteri

Tarayıcıda çalışan, kayıtlar arasında geçmiş (commit) tutan kişisel sistem defteri.

## Özellikler

- Yeni kayıt oluşturma, düzenleme ve silme
- Her kayıt için sürüm numarası (version)
- Her işlem için commit benzeri geçmiş kaydı (hash + mesaj + zaman)
- Etiketler ve etiket filtresi
- Metin arama
- Açık / koyu tema
- JSON olarak dışa / içe aktarma
- Klavye kısayolları: `Ctrl/Cmd + N` yeni kayıt, `Esc` kapat
- Veriler tarayıcı localStorage’da saklanır

## Nasıl çalıştırılır

1. `index.html` dosyasını bir tarayıcıda açın.
2. Veya yerel bir sunucu ile açın (canlı sunucu eklentisi vb.).

Hiçbir sunucu veya kurulum gerekmez. Tamamen istemci tarafında çalışır.

## Commit / Geçmiş mantığı

Her kayıt oluşturma, güncelleme veya silme işlemi bir "commit" olarak geçmişe yazılır:

- Kısa hash
- Kullanıcının girdiği veya otomatik oluşan mesaj
- Zaman damgası
- İşlem türü (create / update / delete)

Geçmiş panelinden tüm kayıtları görebilirsiniz. En fazla 500 geçmiş kaydı tutulur.

## Dosyalar

- `index.html` — arayüz
- `style.css` — stiller
- `app.js` — uygulama mantığı

Ergin Kaplan
