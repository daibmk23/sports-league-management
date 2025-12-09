# Sports League Management System - Test Guide

## 🚀 Quick Start

### Starting the Application

1. **Start Docker containers (Backend + Database):**
```bash
cd sports-league-management
docker-compose up -d
```

2. **Wait for database initialization** (~30 seconds for first run)

3. **Start Frontend:**
```bash
cd sports_league_fe
pnpm install  # First time only
pnpm dev
```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000

---

## 👤 Test Accounts

All accounts use the password: `123456`

### Admin
| Email | Password | Description |
|-------|----------|-------------|
| admin@league.com | 123456 | System Administrator |

### Coaches (Turkish Super Lig)
| Email | Password | Team |
|-------|----------|------|
| coach.gs@mail.com | 123456 | Galatasaray |
| coach.fb@mail.com | 123456 | Fenerbahçe |
| coach.bjk@mail.com | 123456 | Beşiktaş |
| coach.ts@mail.com | 123456 | Trabzonspor |

### Coaches (Premier League)
| Email | Password | Team |
|-------|----------|------|
| coach.manu@mail.com | 123456 | Manchester United |
| coach.liv@mail.com | 123456 | Liverpool |
| coach.che@mail.com | 123456 | Chelsea |
| coach.ars@mail.com | 123456 | Arsenal |

### Medical Staff (Turkish Super Lig)
| Email | Password | Team |
|-------|----------|------|
| med.gs@mail.com | 123456 | Galatasaray |
| med.fb@mail.com | 123456 | Fenerbahçe |
| med.bjk@mail.com | 123456 | Beşiktaş |
| med.ts@mail.com | 123456 | Trabzonspor |

### Medical Staff (Premier League)
| Email | Password | Team |
|-------|----------|------|
| med.manu@mail.com | 123456 | Manchester United |
| med.liv@mail.com | 123456 | Liverpool |
| med.che@mail.com | 123456 | Chelsea |
| med.ars@mail.com | 123456 | Arsenal |

### Referees
| Email | Password | Experience |
|-------|----------|------------|
| ref1@mail.com | 123456 | senior |
| ref2@mail.com | 123456 | senior |
| ref3@mail.com | 123456 | mid |
| ref4@mail.com | 123456 | mid |
| ref5@mail.com | 123456 | junior |
| ref6@mail.com | 123456 | junior |

### Sample Players (Galatasaray)
| Email | Password | Position |
|-------|----------|----------|
| muslera@mail.com | 123456 | Goalkeeper |
| nelsson@mail.com | 123456 | Defender |
| torreira@mail.com | 123456 | Midfielder |
| icardi@mail.com | 123456 | Forward |

### Free Agents (Market)
| Email | Password | Position |
|-------|----------|----------|
| freeagent1@mail.com | 123456 | Forward |
| freeagent2@mail.com | 123456 | Midfielder |
| freeagent3@mail.com | 123456 | Defender |
| freeagent4@mail.com | 123456 | Goalkeeper |
| ... | 123456 | ... |

---

## 🧪 Test Scenarios

### 1. Admin Test Flow

**Login:** admin@league.com / 123456

#### 1.1 View Leagues
- Navigate to Admin Dashboard
- See both leagues: Turkish Super Lig and Premier League
- Check current date (should be 09/12/2025)
- View league status (started/not started)

#### 1.2 Create New League
1. Click "Create League" tab
2. Fill in:
   - Name: "Bundesliga"
   - Country: "Germany"
   - Season: "2025-2026"
   - Start Date: 09/12/2025
3. Click "Create League"

#### 1.3 Create New Team
1. Click "Create Team" tab
2. Fill in:
   - Name: "Bayern Munich"
   - League: Select "Bundesliga"
   - Budget: 50000000
   - Stadium: "Allianz Arena"
   - City: "Munich"
   - Capacity: 75000
3. Click "Create Team"

#### 1.4 League Readiness Check
- Go to "League Management" tab
- Select a league
- See which teams are missing coaches or medical staff
- Leagues cannot start without coach + medical staff for each team

#### 1.5 Start League
1. Ensure all teams have coach and medical staff
2. Click "Start League" button
3. Fixtures will be generated automatically

#### 1.6 Advance Day
1. After matches are played (completed)
2. Click "Advance Day" to progress the season
3. Check the new current date

#### 1.7 View Fixtures
1. Navigate to "Matches & Fixtures"
2. Select league and week
3. View scheduled matches
4. Assign referees to matches

#### 1.8 View Standings
1. Navigate to "League Standings"
2. Select a league
3. View team positions, points, goal difference

---

### 2. Coach Test Flow

**Login:** coach.gs@mail.com / 123456

#### 2.1 View Squad
- Navigate to Coach Dashboard
- See all players in your team (Galatasaray)
- View player stats: goals, assists, yellow cards
- Check player availability (injured/suspended status)

#### 2.2 Transfer Market (When Transfer Window is Open)
1. Go to "Transfer Market" tab
2. Browse available free agents
3. Click "Make Offer" on a player
4. Check your budget decreases after successful purchase

#### 2.3 Release Player
1. Go to "Squad" tab
2. Find a player you want to release
3. Click the trash icon to release them
4. Player goes to the transfer market

#### 2.4 Create Training Session
1. Go to "Training" tab
2. Fill in training details:
   - Date: Pick a future date
   - Time: 10:00
   - Focus: Fitness/Tactics/Shooting/etc.
3. Select players to invite
4. Click "Create Training"

#### 2.5 Submit Match Lineup
1. Go to "Lineup" tab
2. Select an upcoming match
3. **Select exactly 6 players**
4. ⚠️ Cannot select:
   - Injured players
   - Players with active red card suspension
5. Click "Submit Lineup"

---

### 3. Player Test Flow

**Login:** muslera@mail.com / 123456

#### 3.1 View Profile
- See personal information
- Current team: Galatasaray
- Position, age, nationality
- Market value

#### 3.2 View Statistics
- Go to "Statistics" tab
- See season stats:
  - Matches played
  - Goals scored
  - Assists
  - Minutes played

#### 3.3 View Injuries
- Go to "Injuries" tab
- See injury history
- Check if currently injured

#### 3.4 View Cards
- Go to "Cards" tab
- See yellow/red card history
- Check active suspensions

#### 3.5 Respond to Training Invitations
1. Go to "Training" tab
2. See pending invitations from coach
3. Accept or Decline each invitation

#### 3.6 View Fixtures
- Go to "Fixtures" tab
- See upcoming team matches
- Check if selected in lineup

#### 3.7 View Standings
- See current league table
- Your team highlighted

---

### 4. Medical Staff Test Flow

**Login:** med.gs@mail.com / 123456

#### 4.1 View Dashboard
- See quick stats:
  - Active injuries
  - Pending requests
  - Healthy players
  - Total players

#### 4.2 Process Approval Requests
1. Go to "Approval Requests" tab
2. Review injury requests from players
3. Click "Approve" or "Reject"

#### 4.3 View All Injuries
1. Go to "Injuries" tab
2. See all current and past injuries
3. Mark recovered players as "Recovered"

#### 4.4 View Team Players Health
1. Go to "Players" tab
2. See health status of all team players
3. Green = Healthy, Red = Injured

#### 4.5 Record New Injury
1. Go to "Add Injury" tab
2. Select a healthy player
3. Choose injury type
4. Set injury date
5. Estimate recovery time
6. Add medical notes
7. Click "Record Injury"

---

### 5. Referee Test Flow

**Login:** ref1@mail.com / 123456

#### 5.1 View Assigned Matches
- See upcoming matches assigned to you
- View match details (teams, date, stadium)

#### 5.2 Start Match
1. Find an upcoming match
2. Click "Start Match"
3. Match status changes to "in_progress"

#### 5.3 Record Match Events (During Live Match)
1. Switch to "Live Match" tab
2. Record events:
   - ⚽ Goals
   - 🟨 Yellow Cards
   - 🟥 Red Cards
   - 🔄 Substitutions
   - 🏥 Injuries
3. Select player, minute, and details
4. Click "Add Event"

#### 5.4 End Match
1. When match is complete
2. Click "End Match"
3. Final score is recorded
4. Match moves to history

#### 5.5 View Match History
- Go to "Match History" tab
- See all completed matches you officiated
- View final scores

---

## 📋 Business Rules to Test

### League Rules
- ✅ Each team must have a coach before league starts
- ✅ Each team must have medical staff before league starts
- ✅ Minimum 2 teams required to start a league
- ✅ Fixtures are generated automatically when league starts

### Match Rules
- ✅ Exactly 6 players required in lineup
- ✅ Injured players cannot be selected
- ✅ Red-carded (suspended) players cannot be selected
- ✅ Only assigned referee can manage a match

### Transfer Rules
- ✅ Transfers only during transfer window
- ✅ Coach can release players to market
- ✅ Players can sign as free agents with asking price
- ✅ Team budget decreases after purchase

### Card Rules
- ✅ Yellow card is a warning
- ✅ Red card = automatic 1 match suspension
- ✅ 2 yellow cards in same match = red card

---

## 🐛 Debugging Tips

### Backend Logs
```bash
docker-compose logs -f backend
```

### Database Access
```bash
docker exec -it sports-league-db mysql -u root -prootpassword sports_league
```

### Reset Database
```bash
docker-compose down -v
docker-compose up -d
```

### Common Issues

1. **"Invalid credentials" on login**
   - Check if database is seeded
   - Verify email and password (123456)

2. **"Cannot start league"**
   - Ensure all teams have coach and medical staff
   - Check for at least 2 teams

3. **"Cannot submit lineup"**
   - Must select exactly 6 players
   - Check for injured/suspended players

4. **"Transfer failed"**
   - Check if transfer window is open
   - Verify team has sufficient budget

---

## 📊 Sample Data Summary

### Leagues
| ID | Name | Country | Teams |
|----|------|---------|-------|
| LIG00001 | Turkish Super Lig | Turkey | 4 |
| LIG00002 | Premier League | England | 4 |

### Teams per League

**Turkish Super Lig:**
- Galatasaray (Budget: €30M)
- Fenerbahçe (Budget: €28M)
- Beşiktaş (Budget: €25M)
- Trabzonspor (Budget: €20M)

**Premier League:**
- Manchester United (Budget: €100M)
- Liverpool (Budget: €95M)
- Chelsea (Budget: €90M)
- Arsenal (Budget: €85M)

### Players per Team: 10
### Free Agents in Market: 10
### Total Players: 90

---

## ✨ UI Features to Test

- [x] Responsive sidebar (collapsible)
- [x] Role-based navigation
- [x] Real-time form validation
- [x] Loading states
- [x] Error handling with alerts
- [x] Badge indicators
- [x] Modal confirmations
- [x] Tab navigation

---

## 📝 Notes

- Current system date: **December 9, 2025**
- All dates in format: DD/MM/YYYY
- Currency: EUR (€)
- Time format: 24-hour (HH:MM)
