# CMS Jant Personel Yönetim Sistemi

CMS Jant için özel tasarlanmış, lüks, metalik ve modern bir arayüze sahip web tabanlı Personel Yönetim Sistemidir.

## Özellikler
- **Kusursuz Lüks Tasarım**: Derin siyah, metalik gri ve kurumsal sarı renkleriyle şık bir kullanıcı deneyimi.
- **Sıfır Hata Matematiksel Mantık**: Personellerin giriş ve çıkış loglarına dayalı kusursuz maaş (hakediş) hesaplama.
- **Veri Güvenliği**: LocalStorage entegrasyonu ile tüm veriler tarayıcı üzerinde tutulur, veri kaybı yaşanmaz.
- **Animasyonlu Raporlama**: Dashboard istatistikleri ve hakediş totali ekrana canlanarak gelir.

## Kurulum ve Çalıştırma Yönergeleri

### Visual Studio Code İle Çalıştırmak (Live Server)
1. **VS Code** uygulamasını açın.
2. Eklentiler (Extensions - `Ctrl+Shift+X` veya `Cmd+Shift+X`) sekmesine gidin.
3. Arama çubuğuna **"Live Server"** (Ritwick Dey tarafından yapılan) yazın ve **Install** diyerek kurun.
4. Bu projenin klasörünü VS Code içinde açın.
5. Alt paneldeki (Status Bar) **"Go Live"** butonuna tıklayın veya `index.html` dosyasına sağ tıklayıp **"Open with Live Server"** seçeneğini seçin.
6. Proje tarayıcınızda `http://127.0.0.1:5500` adresinde açılacaktır.

### Yayına Almak (Netlify / Vercel / GitHub Pages)

Bu proje statik bir HTML/CSS/JS projesi olduğu için sunucu veya veritabanı kurulumuna ihtiyaç duymaz. Tamamen ücretsiz bir şekilde kolayca canlıya alabilirsiniz!

**Önerilen: Netlify Üzerinden Yayına Alma**
1. [Netlify.com](https://www.netlify.com/) adresine gidin ve üye olun.
2. Sisteme giriş yaptıktan sonra **"Add new site"** > **"Deploy manually"** seçeneğine tıklayın.
3. Bilgisayarınızdaki proje klasörünü sürükleyip ekrandaki kutuya bırakın.
4. Saniyeler içinde tamamlanacak, Netlify size canlı bir link (Örn: `cms-jant-app.netlify.app`) verecektir.

**Alternatif: Vercel**
1. [Vercel.com](https://vercel.com/) üzerinden giriş yapın.
2. Sağ üstten **"Add New..."** > **"Project"** deyin.
3. Projenizi klasör olarak veya GitHub ile bağlayarak yükleyin ve yayınlayın.

## Kullanım Notları
* İlk girişte örnek girişi `admin` ve şifreyi `cms123` kullanarak gerçekleştirebilirsiniz.
* Program silinen tüm şablon ve hayalet verilerin geri gelmemesi prensibiyle yazılmıştır. Eğer sistemde hata varsa Ayarlar paneli altından veya Tarayıcınızın Inspect > Application > Local Storage kısmından "Sistemi Sıfırla" yapabilirsiniz.

> Yapan: Profesyonel CMS Jant Yazılım Geliştiricisi
