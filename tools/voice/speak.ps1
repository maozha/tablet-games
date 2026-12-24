# Speaks a list of SSML snippets into wav files with the voices that are built into Windows 10/11 (works without internet).
#   powershell -ExecutionPolicy Bypass -File speak.ps1 -List jobs.json -Out folder
# jobs.json: [{ "id": "0001", "voice": "Zira", "ssml": "<prosody ...>text</prosody>" }, ...]
param([string]$List, [string]$Out)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(-1); $t.Result }
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voices = @{}; foreach ($v in [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices) { if ($v.Language -eq 'en-US') { $voices[($v.DisplayName -replace '^Microsoft ', '')] = $v } }
$jobs = Get-Content -Raw -Encoding UTF8 $List | ConvertFrom-Json
New-Item -ItemType Directory -Force $Out | Out-Null
$bad = 0
foreach ($j in $jobs) {
  $synth.Voice = $voices[$j.voice]
  $x = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">' + $j.ssml + '</speak>'
  try {
    $s = Wait-Op ($synth.SynthesizeSsmlToStreamAsync($x)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $r = New-Object Windows.Storage.Streams.DataReader($s.GetInputStreamAt(0))
    [void](Wait-Op ($r.LoadAsync([uint32]$s.Size)) ([uint32]))
    $b = New-Object byte[] ([int]$s.Size); $r.ReadBytes($b)
    [IO.File]::WriteAllBytes((Join-Path $Out ($j.id + '.wav')), $b)
  } catch { $bad++; Write-Output ('FAILED ' + $j.id + ' ' + $j.ssml + ' ' + $_.Exception.Message) }
}
Write-Output ('done ' + $jobs.Count + ', failed ' + $bad + ', voices ' + (($voices.Keys | Sort-Object) -join ', '))
