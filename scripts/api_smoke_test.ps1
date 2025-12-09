try {
  $login = Invoke-RestMethod -Method Post -Uri 'http://localhost:8000/api/auth/login/' -ContentType 'application/json' -Body (@{ email='admin@league.com'; password='123456' } | ConvertTo-Json)
} catch {
  Write-Error "Login failed: $_"
  exit 1
}

Write-Output "LOGIN_RESPONSE: $($login | ConvertTo-Json -Depth 5)"
$token = $login.token
$headers = @{ Authorization = "Bearer $token" }

try {
  $app = Invoke-RestMethod -Method Get -Uri 'http://localhost:8000/api/admin/app-state/' -Headers $headers
  Write-Output "APP_STATE_RESPONSE: $($app | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to get app state: $_"
}

try {
  $leagues = Invoke-RestMethod -Method Get -Uri 'http://localhost:8000/api/admin/leagues/' -Headers $headers
  Write-Output "LEAGUES_RESPONSE: $($leagues | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to get leagues: $_"
  exit 1
}

$lid = $leagues.leagues[0].league_ID
Write-Output "SELECTED_LEAGUE: $lid"

try {
  $detail = Invoke-RestMethod -Method Get -Uri "http://localhost:8000/api/admin/leagues/$lid/" -Headers $headers
  Write-Output "LEAGUE_DETAIL: $($detail | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to get league detail: $_"
}

try {
  $open = Invoke-RestMethod -Method Post -Uri "http://localhost:8000/api/admin/leagues/$lid/transfer-window/" -Headers $headers -ContentType 'application/json' -Body (@{ action='open' } | ConvertTo-Json)
  Write-Output "OPEN_RESPONSE: $($open | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to open transfer window: $_"
}

try {
  $verify = Invoke-RestMethod -Method Get -Uri "http://localhost:8000/api/admin/leagues/$lid/" -Headers $headers
  Write-Output "VERIFY_LEAGUE: $($verify | ConvertTo-Json -Depth 5)"
} catch {
  Write-Error "Failed to verify league: $_"
}
