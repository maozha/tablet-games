# Listens to every clip with the speech recogniser that is built into Windows and compares it with the written line.
param([string]$List, [int]$Part = 0, [int]$Parts = 1, [string]$Out)
Add-Type -AssemblyName System.Speech
$items = Get-Content -Raw -Encoding UTF8 $List | ConvertFrom-Json
$norm = { param($s) (($s -replace "[^A-Za-z' ]", ' ') -replace '\s+', ' ').Trim() }
$choices = New-Object System.Speech.Recognition.Choices; $seen = @{}
foreach ($i in $items) { $t = & $norm $i.text; if ($t -and -not $seen.ContainsKey($t.ToLower())) { $seen[$t.ToLower()] = 1; $choices.Add($t) } }
$gb = New-Object System.Speech.Recognition.GrammarBuilder($choices); $gb.Culture = 'en-US'
$eng = New-Object System.Speech.Recognition.SpeechRecognitionEngine((New-Object System.Globalization.CultureInfo('en-US')))
$eng.LoadGrammar((New-Object System.Speech.Recognition.Grammar($gb)))
$rows = New-Object System.Collections.ArrayList
for ($k = $Part; $k -lt $items.Count; $k += $Parts) {
  $i = $items[$k]; $got = ''; $conf = 0
  try { $eng.SetInputToWaveFile($i.wav); $r = $eng.Recognize(); if ($r) { $got = $r.Text; $conf = $r.Confidence } } catch { $got = 'ERROR ' + $_.Exception.Message }
  $ok = ($got.ToLower() -eq (& $norm $i.text).ToLower())
  [void]$rows.Add([pscustomobject]@{ ok = $ok; conf = [math]::Round($conf, 2); text = $i.text; heard = $got })
}
$rows | ConvertTo-Json -Compress | Out-File -Encoding utf8 $Out
