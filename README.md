# Muhsin Ulusoy — Dijital Portföy

Statik, Türkçe kişisel portföy sitesi. HTML, CSS ve çok küçük bir JavaScript parçası dışında bağımlılığı yoktur.

## Cloudflare Pages dağıtımı

Bu depo Cloudflare Pages ile Git entegrasyonu üzerinden yayınlanacak şekilde hazırlanmıştır.

- Repository: `mhsnlsy/mhsnlsy.github.io`
- Production branch: `main`
- Framework preset: `None`
- Build command: boş bırak
- Build output directory: `.` (depo kökü)
- Root directory: varsayılanı kullan (depo kökü)
- Custom domain: `muhsinulusoy.dev`

Deponun kökündeki `index.html` doğrudan yayınlanır; derleme veya paket kurulumu gerekmez. Cloudflare Pages projesini oluşturduktan sonra **Custom domains** bölümünden `muhsinulusoy.dev` alan adını ekle. Alan adı aynı Cloudflare hesabında bir zone olarak yönetiliyorsa gerekli DNS kaydını Pages oluşturur.

## Yerel önizleme

Herhangi bir statik HTTP sunucusuyla depo kökünü yayınlamak yeterlidir. Site framework veya bağımlılık kurulumu gerektirmez.
