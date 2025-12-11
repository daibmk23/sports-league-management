# Sports League Management - Veritabanı Durumu

> **Son Güncelleme:** 11 Aralık 2025  
> **Güncelleyen:** Anıl

## 📋 Genel Bakış

Bu belge, Sports League Management sisteminin veritabanı yapısını ve mevcut demo verilerini açıklar.

---

## 🗄️ Şema Dosyaları

| Dosya | Açıklama |
|-------|----------|
| `sports_league_be/api/schemas/init_v2.sql` | Ana şema (tablolar, view'ler, trigger'lar) |
| `sports_league_be/api/schemas/seed_demo_data_v2.sql` | Demo veriler |

### Şemayı Sıfırlamak İçin:
```bash
docker exec -i sports_league_db mysql -u root -prootpassword -e "DROP DATABASE IF EXISTS sports_league; CREATE DATABASE sports_league;"
docker exec -i sports_league_db mysql -u root -prootpassword sports_league < sports_league_be/api/schemas/init_v2.sql
docker exec -i sports_league_db mysql -u root -prootpassword sports_league < sports_league_be/api/schemas/seed_demo_data_v2.sql
```

---

## 👥 Kullanıcı Tipleri ve Test Hesapları

| Rol | Kullanıcı Adı | Şifre | Açıklama |
|-----|---------------|-------|----------|
| **Admin** | `admin` | `123` | Sistem yöneticisi |
| **Coach** | `coach_1` - `coach_10` | `123` | Her takıma bir koç |
| **Medical** | `med_1` - `med_10` | `123` | Her takıma bir sağlık personeli |
| **Referee** | `referee_1` - `referee_5` | `123` | 5 hakem |
| **Player** | `player_1` - `player_120` | `123` | 120 oyuncu |

> ⚠️ **NOT:** Login sistemi şu an `user_ID` yerine `user_name` ile çalışıyor. Bu bir bug değil, bilinçli bırakıldı. Örneğin admin girişi için `A0000001` yerine `admin` kullanılıyor.

---

## 🏆 Demo Veriler

### Lig
- **Süper Lig** (L0000001) - 2025/26 sezonu

### Takımlar (10 adet)
| ID | Takım | Puan | Bütçe | Koç |
|----|-------|------|-------|-----|
| T0000001 | Galatasaray | 3 | 5,000,000 ₺ | coach_1 |
| T0000002 | Fenerbahce | 0 | 4,500,000 ₺ | coach_2 |
| T0000003 | Besiktas | 0 | 4,000,000 ₺ | coach_3 |
| T0000004 | Trabzonspor | 0 | 3,500,000 ₺ | coach_4 |
| T0000005 | Basaksehir | 0 | 3,000,000 ₺ | coach_5 |
| T0000006 | Konyaspor | 0 | 2,500,000 ₺ | coach_6 |
| T0000007 | Antalyaspor | 0 | 2,500,000 ₺ | coach_7 |
| T0000008 | Sivasspor | 0 | 2,000,000 ₺ | coach_8 |
| T0000009 | Gaziantep FK | 0 | 2,000,000 ₺ | coach_9 |
| T0000010 | Adana Demirspor | 0 | 1,500,000 ₺ | coach_10 |

### Oyuncu Dağılımı
- **Her takımda 12 oyuncu** (toplam 120)
- Pozisyonlar: Goalkeeper, Defender, Midfielder, Forward
- Jersey numaraları: 1-12

### Maçlar (3 adet)

| ID | Tarih | Ev Sahibi | Deplasman | Skor | Durum |
|----|-------|-----------|-----------|------|-------|
| MATCH001 | 2025-12-07 | Galatasaray | Fenerbahce | 2-1 | ✅ Oynandı |
| MATCH002 | 2025-12-08 | Besiktas | Trabzonspor | 1-1 | ✅ Oynandı |
| MATCH003 | 2025-12-09 | Basaksehir | Konyaspor | 2-0 | ✅ Oynandı |

### Sakatlıklar (5 adet)

| Oyuncu | Takım | Şiddet | Başlangıç | Bitiş | Oynayabilir |
|--------|-------|--------|-----------|-------|-------------|
| player_3 | Galatasaray | serious | 2025-12-01 | 2025-12-20 | ❌ |
| player_5 | Galatasaray | medium | 2025-12-05 | 2025-12-15 | ❌ |
| player_7 | Galatasaray | minor | 2025-12-10 | 2025-12-14 | ✅ |
| player_15 | Fenerbahce | serious | 2025-11-25 | 2025-12-25 | ❌ |
| player_27 | Besiktas | medium | 2025-12-08 | 2025-12-18 | ✅ |

### Kartlar
- **player_17** (Fenerbahce) - Sarı kart (MATCH001, 55')

### Serbest Oyuncu (Market)
- **free_agent_1** (P0000121) - Forward, Brezilyalı, 500,000 ₺

---

## 🗃️ Tablo Yapısı

### Ana Tablolar
```
user                    - Tüm kullanıcılar (admin, coach, player, medical, referee)
player                  - Oyuncu detayları (pozisyon, maaş, market durumu)
coach                   - Koç detayları (formasyon, takım)
medical_staff           - Sağlık personeli
referee                 - Hakem bilgileri
team                    - Takımlar
league                  - Ligler
stadium                 - Stadyumlar
```

### İlişki Tabloları
```
player_in_team          - Oyuncu-takım ilişkisi
match                   - Maç bilgileri
match_roster_player     - Maç kadrosu
direct                  - Hakem-maç ataması
```

### Geçmiş/Log Tabloları
```
injury_history          - Sakatlık geçmişi
player_card_history     - Kart geçmişi
match_event             - Maç olayları (gol, kart, sakatlık)
transfer_transaction    - Transfer geçmişi
team_budget_ledger      - Bütçe hareketleri
```

### Yeni Tablolar (v2)
```
player_market_listing   - Transfer pazarı listelemeleri
training_invitation     - Antrenman davetiyeleri
season_calendar         - Sezon takvimi
medical_approval        - Sağlık onayları
```

---

## 🔄 Trigger'lar

| Trigger | Açıklama |
|---------|----------|
| `trg_single_admin` | Sadece 1 admin olmasını sağlar |
| `trg_player_new_to_market` | Yeni oyuncu otomatik pazara eklenir |
| `trg_budget_ledger` | Bütçe değişikliklerini loglar |
| `trg_red_card_suspend` | Kırmızı kart = 1 maç ceza |
| `trg_roster_cap` | Takım başına max 30 oyuncu |
| `trg_referee_double_book` | Hakem aynı gün 2 maça atanamaz |
| `trg_match_event_stats` | Maç olayları istatistikleri günceller |

---

## 📊 View'ler

| View | Açıklama |
|------|----------|
| `league_standings` | Puan durumu |
| `player_season_stats` | Oyuncu sezon istatistikleri |

---

## 🛠️ Sık Kullanılan Sorgular

### Puan Durumu
```sql
SELECT * FROM league_standings ORDER BY points DESC, goal_diff DESC;
```

### Aktif Sakatlıklar
```sql
SELECT u.user_name, t.name as team, ih.severity, ih.recovery_end_date
FROM injury_history ih
JOIN user u ON u.user_ID = ih.user_ID
JOIN player_in_team pit ON pit.player_ID = ih.user_ID
JOIN team t ON t.team_ID = pit.team_ID
WHERE ih.recovery_end_date > CURDATE();
```

### Takım Kadrosu
```sql
SELECT u.user_name, p.position, pit.jersey_number
FROM player_in_team pit
JOIN user u ON u.user_ID = pit.player_ID
JOIN player p ON p.user_ID = pit.player_ID
WHERE pit.team_ID = 'T0000001'
ORDER BY pit.jersey_number;
```

---

## 📝 Değişiklik Geçmişi

| Tarih | Değişiklik |
|-------|------------|
| 11 Aralık 2025 | Şema v2 oluşturuldu, seed data güncellendi |
| 11 Aralık 2025 | Sakatlık verileri eklendi |
| 11 Aralık 2025 | MATCH002, MATCH003 tarihleri 8-9 Aralık olarak güncellendi |
| 11 Aralık 2025 | Medical model `recovery_time` → `recovery_end_date` düzeltildi |

---

## ⚡ Bilinen Sorunlar / TODO

1. ~~Login `user_ID` yerine `user_name` kullanıyor~~ (Bilinçli bırakıldı)
2. Frontend bazı sayfalar hala mock data kullanıyor
3. Transfer market UI henüz tam entegre değil

---

## 🔗 API Endpoints

### Public
- `POST /api/auth/login/` - Giriş
- `POST /api/auth/register/` - Kayıt

### Authenticated
- `GET /api/matches/list/` - Maç listesi
- `GET /api/matches/{id}/` - Maç detayı
- `GET /api/statistics/standings/` - Puan durumu
- `GET /api/statistics/player-stats/` - Oyuncu istatistikleri

### Role-specific
- `GET /api/medical/injuries/` - Sakatlıklar (medical)
- `GET /api/coach/squad/` - Kadro (coach)
- `GET /api/admin/teams/` - Takımlar (admin)
