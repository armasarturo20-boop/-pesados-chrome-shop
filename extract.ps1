$content = Get-Content "C:\Users\armas\.gemini\antigravity\brain\33c8d1d3-7e25-4bff-b0d6-2a385ef1e077\.system_generated\steps\306\content.md" -Raw
$jsonStart = $content.IndexOf('{"version"')
$jsonEnd = $content.LastIndexOf('}')

if ($jsonStart -ge 0 -and $jsonEnd -gt $jsonStart) {
    # Extract the JSON payload
    $cleanJson = $content.Substring($jsonStart, $jsonEnd - $jsonStart + 1)
    
    # Save it to a JSON file
    Set-Content -Path "C:\Users\armas\.gemini\antigravity\scratch\pesados-chrome-shop\js\productos.json" -Value $cleanJson -Encoding UTF8
    Write-Host "JSON saved to js\productos.json successfully."
} else {
    Write-Host "Failed to extract JSON array. Start: $jsonStart, End: $jsonEnd"
}
