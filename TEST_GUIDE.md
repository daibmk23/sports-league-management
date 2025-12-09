# 🏆 Sports League Management - Test Rehberi

Bu rehber, uygulamanın tüm özelliklerini test etmeniz için adım adım talimatlar içerir.

## 📋 Genel Bilgiler

### Hazır Veriler
- **2 Lig**: Türkiye Süper Lig, Premier League
- **8 Takım**: 4 Türk takımı, 4 İngiliz takımı
- **10 Free Agent**: Transfer piyasasında
- **5 Kullanıcı Tipi**: Admin, Coach, Player, Medical Staff, Referee

### Tüm Şifreler: `123456`

---

## 🔐 Giriş Bilgileri

### Admin
- **Email**: `admin@superlig.com`

### Teknik Direktörler (Coaches)
| Takım | Email |
|-------|-------|
| Galatasaray | `coach.gs@mail.com` |
| Fenerbahçe | `coach.fb@mail.com` |
| Beşiktaş | `coach.bjk@mail.com` |
| Trabzonspor | `coach.ts@mail.com` |

### Oyuncular (Players)
| İsim | Email | Takım | Pozisyon |
|------|-------|-------|----------|
| Fernando Muslera | `player1@mail.com` | Galatasaray | GK |
| Davinson Sánchez | `player2@mail.com` | Galatasaray | DF |
| Victor Osimhen | `player5@mail.com` | Galatasaray | FW |
| Dominik Livakovic | `player11@mail.com` | Fenerbahçe | GK |
| Edin Dzeko | `player15@mail.com` | Fenerbahçe | FW |
| Mert Günok | `freeagent1@mail.com` | Free Agent | GK |
| Yusuf Yazıcı | `freeagent10@mail.com` | Free Agent | MF |

### Sağlık Ekibi (Medical Staff)
| Takım | Email |
|-------|-------|
| Galatasaray | `med.gs@mail.com` |
| Fenerbahçe | `med.fb@mail.com` |

### Hakemler (Referees)
| İsim | Email |
|------|-------|
| Cüneyt Çakır | `ref1@mail.com` |
| Halil Umut Meler | `ref2@mail.com` |

---

## 🎯 Test Senaryoları

### Senaryo 1: Tam Sezon Simülasyonu

#### Adım 1: Admin olarak giriş yapın
```
URL: http://localhost:3000/login
Email: admin@superlig.com
Password: 123456
```

#### Adım 2: Ligleri başlatın
1. **Dashboard** > **Leagues** menüsüne gidin
2. Her iki lig için "Start League" butonuna tıklayın
3. Bu işlem fikstürleri otomatik oluşturur

#### Adım 3: Hakem ataması yapın
1. **Fixtures** sekmesine gidin
2. Her maç için "Assign Referee" butonuna tıklayın
3. Hakem seçin ve atayın

> ⚠️ **Not**: Aynı gün iki maça aynı hakem atanamaz!

#### Adım 4: Günü ilerletin
1. **Advance All Leagues** butonuna tıklayın
2. Bu işlem tüm liglerin tarihini eş zamanlı ilerletir
3. Maç günü geldiğinde maçlar oynanabilir duruma geçer

---

### Senaryo 2: Maç Oynama Süreci

#### Adım 1: Coach olarak kadro gönder
```
Email: coach.gs@mail.com
Password: 123456
```
1. Dashboard'da "Upcoming Matches" bölümünü görün
2. Maça tıklayın
3. 11 oyuncu seçip "Submit Lineup" yapın

#### Adım 2: Karşı takım da kadro gönderir
```
Email: coach.fb@mail.com
Password: 123456
```
1. Aynı şekilde kadro gönderin

#### Adım 3: Hakem maçı yönetir
```
Email: ref1@mail.com
Password: 123456
```
1. **My Matches** bölümünde maçı görün
2. "Start Match" butonuna tıklayın
3. Olayları kaydedin:
   - **Goal**: Gol atan oyuncuyu seçin, dakika girin
   - **Card**: Kart alan oyuncuyu seçin (sarı/kırmızı)
   - **Substitution**: Oyuncu değişikliği yapın
   - **Injury**: Sakatlık bildirin
4. "Complete Match" ile maçı bitirin

#### Adım 4: Sonuçları kontrol edin
- Admin olarak standings'e bakın
- Puanlar otomatik hesaplanır

---

### Senaryo 3: Transfer İşlemleri

#### Adım 1: Admin transfer penceresini açar
```
Email: admin@superlig.com
```
1. League detayına gidin
2. "Open Transfer Window" butonuna tıklayın

#### Adım 2: Coach market'e bakar
```
Email: coach.gs@mail.com
```
1. **Market** sayfasına gidin
2. Free agent'ları ve listelenmiş oyuncuları görün
3. Teklif yapmak için "Make Offer" tıklayın
4. Teklif tutarını girin

#### Adım 3: Teklife yanıt (oyuncu free agent değilse)
- Hedef takımın coach'u **Incoming Offers** sekmesinden kabul/red yapar

#### Adım 4: Player transfer listesine girme ister
```
Email: player5@mail.com
```
1. Dashboard'da "Request Transfer Listing" butonuna tıklayın

---

### Senaryo 4: Antrenman Yönetimi

#### Adım 1: Coach antrenman oluşturur
```
Email: coach.gs@mail.com
```
1. **Training** sayfasına gidin
2. "New Training" butonuna tıklayın
3. Tarih, tip ve notları girin
4. "Create Training" yapın
5. "Invite Players" ile oyuncuları davet edin

#### Adım 2: Oyuncu davete yanıt verir
```
Email: player1@mail.com
```
1. Dashboard'da **Training** sekmesine gidin
2. Daveti görün
3. "Accept" veya "Decline" yapın

---

### Senaryo 5: Sakatlık ve Medikal Onay

#### Adım 1: Medical Staff sakatlık bildirir
```
Email: med.gs@mail.com
```
1. Dashboard'da "Report Injury" butonuna tıklayın
2. Oyuncuyu seçin
3. Sakatlık tipi ve şiddetini seçin
4. Tahmini iyileşme tarihini girin

#### Adım 2: Coach medikal onay ister
```
Email: coach.gs@mail.com
```
1. Sakatlanmış oyuncu için "Request Medical Approval" yapın
2. Bu, oyuncunun antrenmana katılabilmesi için gerekli

#### Adım 3: Medical Staff onay verir
```
Email: med.gs@mail.com
```
1. **Medical Approvals** sekmesine gidin
2. Bekleyen istekleri görün
3. "Approve" veya "Reject" yapın

#### Adım 4: Sakatlıktan döndür
1. **Active Injuries** sekmesinde
2. "Clear" butonuyla oyuncuyu sağlıklı işaretle

---

### Senaryo 6: Çoklu Lig Yönetimi

#### Admin: Tüm ligleri eş zamanlı ilerlet
```
Email: admin@superlig.com
```
1. **Leagues** sayfasına gidin
2. **Advance All Leagues** butonuna tıklayın
3. Tüm ligler aynı gün artışıyla ilerler

> 💡 **İpucu**: Tek lig için "Advance Day +1" kullanın

#### Yeni Lig Oluşturma
1. **New League** butonuna tıklayın
2. İsim, sezon, başlangıç tarihi girin
3. Oluşturduktan sonra takım ekleyin

---

## 🖥️ Frontend Sayfaları

### Admin Sayfaları
- `/dashboard/admin` - Ana dashboard
- `/dashboard/admin/leagues` - Lig yönetimi
- `/dashboard/admin/leagues/[id]` - Lig detayı (takımlar, fikstür, puan durumu)

### Coach Sayfaları
- `/dashboard/coach` - Ana dashboard
- `/dashboard/coach/training` - Antrenman yönetimi
- `/dashboard/coach/market` - Transfer market

### Player Sayfaları
- `/dashboard/player` - Ana dashboard (profil, istatistikler, antrenman)

### Medical Staff Sayfaları
- `/dashboard/medical` - Ana dashboard (sakatlıklar, onaylar, oyuncular)

### Referee Sayfaları
- `/dashboard/referee` - Atanan maçlar

---

## 🔧 API Endpoints

### Admin Endpoints
```
GET  /api/admin/dashboard/
GET  /api/admin/leagues/
POST /api/admin/leagues/create/
GET  /api/admin/leagues/{id}/
POST /api/admin/leagues/{id}/start/
POST /api/admin/leagues/{id}/advance-day/
POST /api/admin/advance-all/
POST /api/admin/leagues/{id}/transfer-window/
POST /api/admin/teams/create/
GET  /api/admin/leagues/{id}/fixtures/
POST /api/admin/matches/{id}/referee/
GET  /api/admin/leagues/{id}/standings/
```

### Coach Endpoints
```
GET  /api/coach/dashboard/
GET  /api/coach/squad/
GET  /api/coach/matches/upcoming/
POST /api/coach/matches/{id}/lineup/
GET  /api/coach/trainings/
POST /api/coach/trainings/create/
POST /api/coach/trainings/{id}/invite/
POST /api/coach/medical-request/
GET  /api/coach/market/
POST /api/coach/market/offer/
GET  /api/coach/market/my-offers/
GET  /api/coach/market/incoming/
POST /api/coach/market/offers/{id}/respond/
```

### Player Endpoints
```
GET  /api/player/dashboard/
GET  /api/player/profile/
GET  /api/player/stats/
GET  /api/player/training-invitations/
POST /api/player/training/{id}/respond/
POST /api/player/transfer/request-listing/
```

### Medical Endpoints
```
GET  /api/medical/dashboard/
GET  /api/medical/players/
POST /api/medical/injuries/report/
GET  /api/medical/injuries/active/
POST /api/medical/injuries/{id}/clear/
GET  /api/medical/approvals/
POST /api/medical/approvals/{id}/respond/
```

### Referee Endpoints
```
GET  /api/referee/dashboard/
GET  /api/referee/matches/
POST /api/referee/matches/{id}/start/
POST /api/referee/matches/{id}/complete/
POST /api/referee/matches/{id}/goal/
POST /api/referee/matches/{id}/card/
POST /api/referee/matches/{id}/substitution/
```

---

## 🧪 Terminal ile Test (cURL)

### Login Test
```bash
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@superlig.com","password":"123456"}'
```

### Get Leagues (with token)
```bash
curl http://localhost:8000/api/admin/leagues/ \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Advance All Leagues
```bash
curl -X POST http://localhost:8000/api/admin/advance-all/ \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## ❓ Sık Karşılaşılan Hatalar

### "Referee already assigned to another match on this date"
- **Çözüm**: Farklı bir hakem seçin veya tarihi değiştirin

### "Transfer window is closed"
- **Çözüm**: Admin olarak transfer penceresini açın

### "Not all matches completed"
- **Çözüm**: Günü ilerletmeden önce o güne ait tüm maçları tamamlayın

### "Player is injured"
- **Çözüm**: Medical staff olarak sakatlığı kaldırın

---

## 📊 Veritabanı Durumu Kontrolü

```bash
# Ligleri gör
docker exec sports_league_db mysql -u root -prootpassword sports_league -e "SELECT * FROM league;"

# Takımları gör
docker exec sports_league_db mysql -u root -prootpassword sports_league -e "SELECT * FROM team;"

# Puan durumunu gör
docker exec sports_league_db mysql -u root -prootpassword sports_league -e "SELECT * FROM league_standings ORDER BY points DESC;"

# Maçları gör
docker exec sports_league_db mysql -u root -prootpassword sports_league -e "SELECT * FROM match;"

# Free agent'ları gör
docker exec sports_league_db mysql -u root -prootpassword sports_league -e "SELECT u.user_ID, u.user_name, p.position, p.market_value FROM user u JOIN player p ON u.user_ID = p.user_ID WHERE u.user_ID LIKE 'FREE%';"
```

---

## 🚀 Hızlı Başlangıç

1. **Frontend**: http://localhost:3000
2. **Backend API**: http://localhost:8000
3. **Admin girişi**: `admin@superlig.com` / `123456`
4. **Ligleri başlat** > **Hakem ata** > **Günü ilerlet** > **Maç oyna**

İyi testler! 🎮⚽
