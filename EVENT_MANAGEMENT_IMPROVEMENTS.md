# Referee Event Management Improvements

## ✅ Implemented Changes

### 1. Missing Event Types Added
**Database**: Event types already existed in schema
- `assist` - For goal assists
- `corner` - Corner kicks
- `throw_in` - Throw-ins

**Frontend**: Added to event dropdown in referee page
- All event types now visible in the selection dropdown
- Clear labeling for each event type

### 2. Substitution - Same Team Enforcement
**Problem**: Substitution could happen between any two players
**Solution**: 
- Added second dropdown "Player In (same team)" that only shows players from the same team as "Player Out"
- Uses team_name to filter available players
- Clear UI showing "Player Out → Player In" flow
- Validation: `secondaryPlayerId` required for substitutions

**Technical Implementation**:
```typescript
// Filter players to show only same team, excluding the player going out
availablePlayers.filter((player: any) => {
  const playerOut = availablePlayers.find((p: any) => p.player_ID === eventPlayerId);
  return playerOut && player.team_name === playerOut.team_name && player.player_ID !== eventPlayerId;
})
```

### 3. Pending Events System
**Problem**: Events were saved immediately to database
**Solution**: Events are stored locally until match finalization

**Workflow**:
1. Referee clicks "Record Event"
2. Fills event details (type, player, minute, description)
3. Clicks "Add Event" → Event added to **pending list** (yellow highlighted card)
4. Events can be removed from pending list before finalization
5. Referee clicks "Finalize Match" → All pending events saved to database at once
6. Match score calculated and points awarded

**UI Features**:
- **Saved Events Card**: Shows events already in database (green)
- **Pending Events Card**: Shows events waiting to be saved (yellow)
  - Yellow background with border
  - "⚠️ These events will be saved when you click 'Finalize Match'" warning
  - Remove button for each pending event
  - Shows substitution details (Player Out → Player In)

### 4. Match Finalization with Point Allocation
**Enhanced Backend Logic** (`finalize_match`):

1. **Score Calculation**: Counts goal events for each team
   ```python
   home_score = sum(1 for g in goal_events if g['team_ID'] == match['home_team_ID'])
   away_score = sum(1 for g in goal_events if g['team_ID'] == match['away_team_ID'])
   ```

2. **Point Allocation**:
   - **Winner**: 3 points
   - **Loser**: 0 points
   - **Draw**: 1 point each

3. **Updates**:
   - Match table: Sets `home_score`, `away_score`, `status = 'completed'`
   - Standings: Automatically calculated via `league_standings` view
   - Points: `(wins * 3) + draws`

4. **Return Data**:
   ```python
   {
     'success': True,
     'result': 'home_win' | 'away_win' | 'draw',
     'final_score': {
       'home_score': 2,
       'away_score': 1
     },
     'points_awarded': {
       'home': 3,
       'away': 0
     }
   }
   ```

### 5. Coach Win Rate Calculation
**New Function**: `CoachModel.get_coach_stats()`

**Calculates**:
- `total_matches`: All completed matches for coach's team
- `wins`: Matches where team scored more goals
- `draws`: Matches with equal scores
- `losses`: Matches where team scored fewer goals
- `win_rate`: `(wins / total_matches) * 100` (percentage)

**Integration**:
- Added to coach dashboard API response
- Returns in `statistics` object
- Dynamically calculated from match results

**Example Response**:
```json
{
  "statistics": {
    "total_matches": 12,
    "wins": 7,
    "draws": 3,
    "losses": 2,
    "win_rate": 58.33
  }
}
```

## Database Schema Notes

### Event Types (Already in Schema)
```sql
event_type ENUM('goal', 'assist', 'yellow_card', 'red_card', 
                'substitution_in', 'substitution_out', 'injury', 
                'corner', 'throw_in')
```

### Standings View (Already Exists)
```sql
CREATE OR REPLACE VIEW league_standings AS
SELECT 
    t.team_ID,
    t.name as team_name,
    COUNT(CASE WHEN win_condition THEN 1 END) as wins,
    COUNT(CASE WHEN draw_condition THEN 1 END) as draws,
    COUNT(CASE WHEN loss_condition THEN 1 END) as losses,
    (wins * 3) + draws as points
FROM team t
LEFT JOIN match m ON (m.home_team_ID = t.team_ID OR m.away_team_ID = t.team_ID)
    AND m.status = 'completed'
GROUP BY t.team_ID;
```

## Technical Details

### Frontend Changes
**File**: `sports_league_fe/src/app/dashboard/referee/page.tsx`

**New State Variables**:
- `pendingEvents`: Array of events not yet saved
- `secondaryPlayerId`: For substitution player in

**Modified Functions**:
- `loadMatchDetails()`: Clears pending events when switching matches
- `handleAddEvent()`: Adds to pending list instead of API call
- `handleFinalizeMatch()`: Saves all pending events, then finalizes match

### Backend Changes
**File**: `sports_league_be/api/models/referee_model.py`
- Enhanced `finalize_match()`: Score calculation, point allocation logic

**File**: `sports_league_be/api/models/coach_model.py`
- New `get_coach_stats()`: Win rate calculation

**File**: `sports_league_be/api/controllers/coach_controller.py`
- Updated `dashboard()`: Includes statistics in response

## Testing Checklist

- [ ] Login as referee
- [ ] Navigate to today's match and click "Manage"
- [ ] Click "Record Event"
- [ ] Test all event types: goal, assist, corner, throw_in, yellow_card, red_card, injury
- [ ] Test substitution:
  - [ ] Select Player Out
  - [ ] Verify Player In dropdown only shows same team players
  - [ ] Verify Player Out is excluded from Player In dropdown
- [ ] Add multiple events - verify they appear in pending (yellow) section
- [ ] Remove a pending event - verify it's removed
- [ ] Click "Finalize Match"
- [ ] Verify all pending events saved to database
- [ ] Verify final score calculated correctly (count goals)
- [ ] Verify match status changed to 'completed'
- [ ] Check standings - verify points awarded correctly
- [ ] Login as coach
- [ ] Check dashboard - verify win rate displayed
- [ ] Win rate should be: (wins / total_matches) * 100

## Migration Notes

**No database migration required** - all event types already exist in schema.

**Points System** - Already implemented via `league_standings` view:
- Automatically calculates based on completed matches
- Winner gets 3 points, draw gets 1 point each

## Future Enhancements

1. **Event Validation**: Prevent duplicate cards, validate substitution limits (3 per team)
2. **Score Display**: Show live score updating as goals are added to pending events
3. **Event Timeline**: Visual timeline of events by minute
4. **Coach Statistics Page**: Dedicated page showing detailed win rate, goals for/against trends
5. **Referee Report**: PDF export of match events and final score
