# Red Card Suspension System Implementation

## Overview
Implemented a comprehensive red card suspension tracking system using a dedicated `red_card_suspension` table instead of simple boolean flags or TEXT columns.

## Database Schema

### New Table: `red_card_suspension`
Tracks every red card incident and which match the player is banned from:

```sql
CREATE TABLE red_card_suspension (
    suspension_ID VARCHAR(20) PRIMARY KEY,
    player_ID VARCHAR(20) NOT NULL,
    team_ID VARCHAR(20) NOT NULL,
    red_card_match_ID VARCHAR(20) NOT NULL,      -- Where card was given
    referee_ID VARCHAR(20) NOT NULL,              -- Who gave the card
    red_card_event_ID VARCHAR(20) NOT NULL,       -- Link to match_event
    suspended_for_match_ID VARCHAR(20) NOT NULL,  -- Which match player is banned from
    status ENUM('active', 'served') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

**Key Columns:**
- `red_card_match_ID`: The match where the player received the red card
- `suspended_for_match_ID`: The team's NEXT match where player cannot play
- `status`: 'active' = ban not served, 'served' = ban completed

## Implementation Details

### 1. Referee: Add Match Event (Red Card)
**File:** [sports_league_be/api/models/referee_model.py](sports_league_be/api/models/referee_model.py#L317-L355)

When referee gives a red card:
1. Sets `player.is_suspended = TRUE` (backward compatibility)
2. Finds the player's team's next scheduled match
3. Creates suspension record in `red_card_suspension` table:
   - Links red card event details (match, referee, event_ID)
   - Specifies which match player is banned from (`suspended_for_match_ID`)
   - Status set to 'active'
4. If no next match exists (last match of season), only flag is set (no error)

### 2. Coach: Lineup Availability Check
**File:** [sports_league_be/api/models/coach_model.py](sports_league_be/api/models/coach_model.py#L640-L656)

When checking if player can be in lineup:
- Queries `red_card_suspension` table for active suspensions
- Checks: `player_ID = ? AND suspended_for_match_ID = ? AND status = 'active'`
- Shows detailed reason: "Suspended (red card from match on DD/MM/YYYY)"
- Player marked as UNAVAILABLE for that specific match

### 3. Coach: Submit Lineup Validation
**File:** [sports_league_be/api/models/coach_model.py](sports_league_be/api/models/coach_model.py#L757-L767)

Extra validation when submitting lineup:
- Double-checks `red_card_suspension` table
- Prevents submission if any selected player has active suspension for that match
- Returns error: "Players [IDs] are suspended (red card ban) for this match"

### 4. Referee: Finalize Match
**File:** [sports_league_be/api/models/referee_model.py](sports_league_be/api/models/referee_model.py#L457-L479)

When match is completed:
1. Updates `red_card_suspension` records: Sets `status = 'served'` where `suspended_for_match_ID = match_id`
2. Clears `is_suspended` flag for players who served their ban
3. No more red cards tracked from the finalized match

## Suspension Logic Flow

### Example Scenario:
**Team A** plays against **Team B** on **January 10, 2025**
- **Player X** from Team A gets red card
- System finds Team A's next match: vs Team C on **January 15, 2025**
- Creates suspension record:
  ```
  red_card_match_ID = "MATCH_JAN10"
  suspended_for_match_ID = "MATCH_JAN15"
  status = 'active'
  ```
- Player X **CANNOT** play in January 15 match
- Player X **CAN** play in January 20 match (two matches later)
- When January 15 match is finalized:
  - Status changes to 'served'
  - `is_suspended` flag cleared
  - Player X available again

## Frontend Display
**File:** [sports_league_fe/src/app/dashboard/coach/page.tsx](sports_league_fe/src/app/dashboard/coach/page.tsx#L520-L620)

Coach squad page shows two sections:
1. **Available Players** (green header)
   - Players who can be selected for lineup
   - Normal table with sell actions

2. **Unavailable Players** (red header, red border)
   - Shows suspension status badge
   - Displays detailed reason: "Suspended (red card from match on DD/MM/YYYY)"
   - Also shows injuries, contract issues, market listings

## Advantages Over Previous Approaches

### Previous Approach 1: Boolean Flag Only
❌ Problem: Couldn't track which match player is banned from
❌ Problem: No audit trail of who gave card or when

### Previous Approach 2: TEXT Columns in Match Table
❌ Problem: Comma-separated IDs in TEXT fields (not clean)
❌ Problem: Hard to query and validate
❌ Problem: No link to red card event

### Current Approach: Dedicated Table ✅
✅ Clean relational structure
✅ Full audit trail (player, match, referee, event)
✅ Explicit tracking of which match player is banned from
✅ Easy to query: `WHERE suspended_for_match_ID = ? AND status = 'active'`
✅ Can track suspension history
✅ Proper foreign key constraints

## Migration Applied
**File:** [002_add_red_card_suspension_table.sql](sports_league_be/api/schemas/migrations/002_add_red_card_suspension_table.sql)

Migration successfully applied to running database:
```bash
✅ Table 'red_card_suspension' created
✅ All foreign key constraints added
✅ Indexes created for performance
```

## Testing Checklist

- [ ] Give red card to player in match
- [ ] Verify suspension record created in `red_card_suspension` table
- [ ] Check player shows as UNAVAILABLE for next match
- [ ] Try to submit lineup with suspended player (should fail)
- [ ] Finalize the suspended match
- [ ] Verify suspension status changes to 'served'
- [ ] Verify player becomes AVAILABLE again
- [ ] Test edge case: Red card in season's last match (should not error)

## Database Queries for Verification

### Check all active suspensions:
```sql
SELECT rcs.*, 
       p.full_name as player_name,
       t.name as team_name,
       red_match.match_day as red_card_day,
       susp_match.match_day as suspended_day
FROM red_card_suspension rcs
JOIN player p ON rcs.player_ID = p.player_ID
JOIN team t ON rcs.team_ID = t.team_ID
JOIN `match` red_match ON rcs.red_card_match_ID = red_match.match_ID
JOIN `match` susp_match ON rcs.suspended_for_match_ID = susp_match.match_ID
WHERE rcs.status = 'active';
```

### Check if player suspended for specific match:
```sql
SELECT * FROM red_card_suspension
WHERE player_ID = 'PLAYER_ID'
  AND suspended_for_match_ID = 'MATCH_ID'
  AND status = 'active';
```

### View suspension history:
```sql
SELECT rcs.*, 
       p.full_name,
       red_match.match_day as card_given_date,
       susp_match.match_day as banned_from_date
FROM red_card_suspension rcs
JOIN player p ON rcs.player_ID = p.player_ID
JOIN `match` red_match ON rcs.red_card_match_ID = red_match.match_ID
JOIN `match` susp_match ON rcs.suspended_for_match_ID = susp_match.match_ID
ORDER BY rcs.created_at DESC;
```

## Files Modified

1. **Database Schema:**
   - [sports_league_be/api/schemas/init.sql](sports_league_be/api/schemas/init.sql#L319-L345) - Added table definition
   - [002_add_red_card_suspension_table.sql](sports_league_be/api/schemas/migrations/002_add_red_card_suspension_table.sql) - Migration file

2. **Backend Models:**
   - [referee_model.py](sports_league_be/api/models/referee_model.py):
     - Lines 317-355: Create suspension records on red card
     - Lines 457-479: Mark suspensions as served on match finalization
   - [coach_model.py](sports_league_be/api/models/coach_model.py):
     - Lines 640-656: Check suspensions for lineup availability
     - Lines 757-767: Validate lineup submission against suspensions

3. **Frontend:**
   - [coach/page.tsx](sports_league_fe/src/app/dashboard/coach/page.tsx#L520-L620) - Display available/unavailable players

## Summary

The red card suspension system now provides:
- ✅ Complete tracking of red card incidents
- ✅ Explicit match-specific suspension enforcement
- ✅ Full audit trail (player, team, referee, matches)
- ✅ Automatic suspension serving after match completion
- ✅ Prevention of suspended players in lineups
- ✅ Clear frontend display with suspension details
- ✅ Clean relational database design
