# Temporary helper: login and fetch fixtures for LIG00002
try {
  $login = Invoke-RestMethod -Method Post -Uri 'http://localhost:8000/api/auth/login/' -ContentType 'application/json' -Body (@{ email='admin@league.com'; password='123456' } | ConvertTo-Json)
} catch {
  Write-Error "Login failed: $_"
  exit 1
}
$token = $login.token
$headers = @{ Authorization = "Bearer $token" }
try {
  $fixtures = Invoke-RestMethod -Method Get -Uri 'http://localhost:8000/api/admin/leagues/LIG00002/fixtures/' -Headers $headers
  $fixtures | ConvertTo-Json -Depth 5
} catch {
  Write-Error "Failed to fetch fixtures: $_"
  exit 1
}
