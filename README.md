# Budget Tracker 💸

Kişisel kullanım için offline bütçe ve borç takip uygulaması.

## Teknolojiler

- Expo + Expo Router
- React Native + TypeScript
- React Native Paper (dark UI)
- AsyncStorage (offline veri)
- Zustand (state yönetimi)
- React Hook Form + Zod (form validasyonu)
- Dayjs (tarih işlemleri)

## Başlatmak için

### Node.js (portable kurulum)

Node.js portable olarak `C:\Users\fatih\node` altına kuruldu.
Her yeni PowerShell oturumunda PATH'e eklemek gerekir:

```powershell
$env:PATH = "$env:USERPROFILE\node;$env:USERPROFILE\node\node_modules\npm\bin;$env:PATH"
```

Kalıcı yapmak için `$PROFILE` dosyasına bu satırı ekleyebilirsiniz.

### Uygulamayı Başlat

```powershell
cd C:\Users\fatih\CascadeProjects\budget-tracker
$env:PATH = "$env:USERPROFILE\node;$env:PATH"
npx expo start --clear
```

Telefonda **Expo Go** uygulamasını açıp QR kodu okutun.

## Proje Yapısı

```
app/                     # Expo Router ekranları
  _layout.tsx            # Root layout + tema
  index.tsx              # Dashboard
  expenses/add.tsx       # Harcama ekle
  cards/
    index.tsx            # Kartlar listesi
    add.tsx              # Kart ekle
    [id].tsx             # Kart detayı
  installments/
    add.tsx              # Yeni taksitli alışveriş
    add-existing.tsx     # Geçmişten devam eden taksit
  debts/
    index.tsx            # Borçlar listesi
    add.tsx              # Borç/kredi ekle

src/
  types/index.ts         # TypeScript type tanımları
  storage/               # AsyncStorage servisleri
  stores/useAppStore.ts  # Zustand store
  services/financeCalculator.ts  # Hesaplama fonksiyonları
  components/            # Reusable componentler
  constants/             # Sabitler (kategoriler, storage key'leri)
  utils/id.ts            # ID üretici
```

## Özellikler

- **Dashboard**: Bugünkü harcama, günlük limit, aylık yük özeti
- **Harcama Ekle**: Nakit/kart, taksit desteği
- **Kredi Kartları**: Ekstre takibi, taksit özeti
- **Taksitli Alışveriş**: Hesap kesim tarihine göre otomatik ekstre hesaplama
- **Devam Eden Taksit**: Geçmiş tarihli taksitleri devam ettirme
- **Borçlar/Krediler**: Aylık ödeme takibi
