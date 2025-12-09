param(
  [string]$LeagueId = 'LIG00002'
)

try {
  $login = Invoke-RestMethod -Method Post -Uri 'http://localhost:8000/api/auth/login/' -ContentType 'application/json' -Body (@{ email='admin@league.com'; password='123456' } | ConvertTo-Json)
} catch {
  Write-Error "Login failed: $_"
  exit 1
}

$token = $login.token
$headers = @{ Authorization = "Bearer $token" }
Write-Output "Authenticated as: $($login.user_id)"

# Start the league (generate fixtures)
try {
  $startResp = Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/admin/leagues/$LeagueId/start/" -Headers $headers
  Write-Output "START_LEAGUE_RESPONSE: $($startResp | ConvertTo-Json -Depth 5)"
} catch {
  $errStr = $_.ToString()
  if ($errStr -like '*League already started*') {
    Write-Output "League already started; continuing with assignment and advancement."
  } else {
    Write-Error "Failed to start league: $_"
    exit 1
  }
}

# Fetch league list to get start date
$leagues = Invoke-RestMethod -Method Get -Uri 'http://localhost:8000/api/admin/leagues/' -Headers $headers
$league = ($leagues.leagues | Where-Object { $_.league_ID -eq $LeagueId })
if (-not $league) { Write-Error "League $LeagueId not found in list"; exit 1 }
$start_day = $league.start_day; $start_month = $league.start_month; $start_year = $league.start_year
$firstPlay = (Get-Date -Year $start_year -Month $start_month -Day $start_day).AddDays(1)
Write-Output "Season start: $start_day/$start_month/$start_year, first play: $($firstPlay.ToString('yyyy-MM-dd'))"

# Get fixtures and filter first-day matches
$fixtures = Invoke-RestMethod -Method Get -Uri "http://localhost:8000/api/admin/leagues/$LeagueId/fixtures/" -Headers $headers
$matches = $fixtures.fixtures | Where-Object { $_.match_day -eq $firstPlay.Day -and $_.match_month -eq $firstPlay.Month -and $_.match_year -eq $firstPlay.Year }
Write-Output "First-day matches count: $($matches.Count)"

# Get referees
$refsResp = Invoke-RestMethod -Method Get -Uri "http://localhost:8000/api/admin/leagues/$LeagueId/referees/" -Headers $headers
$refs = $refsResp.referees
Write-Output "Found referees: $($refs.Count)"

# Assign referees round-robin to matches
$i = 0
foreach ($m in $matches) {
  $ref = $refs[$i % $refs.Count]
  $refId = $ref.user_ID
  try {
    $assign = Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/admin/matches/$($m.match_ID)/assign-referee/" -Headers $headers -ContentType 'application/json' -Body (@{ referee_id = $refId } | ConvertTo-Json)
    Write-Output "Assigned referee $refId to match $($m.match_ID): $($assign | ConvertTo-Json -Depth 3)"
  } catch {
    Write-Error "Failed to assign referee $refId to match $($m.match_ID): $_"
  }
  $i++
}

# Mark season and league as started via direct DB update
$seasonId = "SEA_${LeagueId}_${start_year}"
$sql = "UPDATE season SET is_started = TRUE WHERE season_ID = '$seasonId'; UPDATE league SET is_started = TRUE WHERE league_ID = '$LeagueId';"
$sql = $sql -replace "`r?`n", ' '
Write-Output "Applying DB updates: $sql"
Write-Output "Running DB update for season/league start"
& docker exec sports_league_db mysql -uuser -ppassword -D sports_league -e $sql

# Set lineups submitted for first-day matches so advance_day can proceed
$lday = $firstPlay.Day; $lmonth = $firstPlay.Month; $lyear = $firstPlay.Year
$sql2 = "UPDATE ``match`` SET home_lineup_submitted = TRUE, away_lineup_submitted = TRUE WHERE league_ID = '$LeagueId' AND match_day = $lday AND match_month = $lmonth AND match_year = $lyear;"
$sql2 = $sql2 -replace "`r?`n", ' '
Write-Output "Running DB update to mark lineups submitted for first-day matches"
& docker exec sports_league_db mysql -uuser -ppassword -D sports_league -e $sql2

# Advance day for league
try {
  $advance = Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/admin/leagues/$LeagueId/advance-day/" -Headers $headers
  Write-Output "ADVANCE_RESPONSE: $($advance | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to advance day: $_"
}

# Final fixtures for that day
$fixturesAfter = Invoke-RestMethod -Method Get -Uri "http://localhost:8000/api/admin/leagues/$LeagueId/fixtures/" -Headers $headers
Write-Output "FIXTURES_AFTER: $($fixturesAfter | ConvertTo-Json -Depth 5)"

Write-Output 'Scenario complete.'
