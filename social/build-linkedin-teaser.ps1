$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$captureRoot = Join-Path $PSScriptRoot 'captures-live'
$build = Join-Path $PSScriptRoot '.build'
$output = Join-Path $PSScriptRoot 'nectar-flight-linkedin-teaser.mp4'
$fontBold = 'C\:/Windows/Fonts/segoeuib.ttf'
$fontRegular = 'C\:/Windows/Fonts/segoeui.ttf'

New-Item -ItemType Directory -Force -Path $build | Out-Null

$takes = @(
    @{ Name = 'flight'; Duration = 2.8 },
    @{ Name = 'boss'; Duration = 5.8 },
    @{ Name = 'storm'; Duration = 5.8 }
)

foreach ($take in $takes) {
    $source = Join-Path $captureRoot $take.Name
    $metaPath = Join-Path $source 'capture.json'
    if (-not (Test-Path -LiteralPath $metaPath)) {
        throw "Missing live capture for $($take.Name). Run: node social/capture-gameplay.mjs"
    }
    $meta = Get-Content -Raw $metaPath | ConvertFrom-Json
    $fps = ([double]$meta.fps).ToString([Globalization.CultureInfo]::InvariantCulture)
    $target = Join-Path $build ("take-{0}.mp4" -f $take.Name)
    & ffmpeg -y -framerate $fps -i (Join-Path $source 'live-%05d.jpg') `
        -t $take.Duration -vf 'fps=30,scale=1920:1080,setsar=1' -an `
        -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p $target
    if ($LASTEXITCODE -ne 0) { throw "Failed to prepare $($take.Name) take." }
}

$silent = Join-Path $build 'live-teaser-silent.mp4'
$flight = Join-Path $build 'take-flight.mp4'
$boss = Join-Path $build 'take-boss.mp4'
$storm = Join-Path $build 'take-storm.mp4'

$filter = @(
    '[0:v][1:v][2:v]concat=n=3:v=1:a=0[base]'
    "[base]drawbox=x=250:y=790:w=1420:h=192:color=0x071219@0.9:t=fill:enable='between(t,0.2,2.45)',drawbox=x=250:y=790:w=12:h=192:color=0xFFD84F:t=fill:enable='between(t,0.2,2.45)',drawtext=fontfile='$fontBold':text='ONE PROMPT STARTED IT.':fontsize=68:fontcolor=white:x=300:y=820:enable='between(t,0.2,2.45)',drawtext=fontfile='$fontRegular':text='Then the prototype had to become a real game.':fontsize=29:fontcolor=0xDDECEF:x=304:y=914:enable='between(t,0.2,2.45)'[s1]"
    "[s1]drawbox=x=250:y=790:w=1420:h=192:color=0x071219@0.9:t=fill:enable='between(t,3.05,5.15)',drawbox=x=250:y=790:w=12:h=192:color=0xFFD84F:t=fill:enable='between(t,3.05,5.15)',drawtext=fontfile='$fontBold':text='REAL COMBAT.':fontsize=68:fontcolor=white:x=300:y=820:enable='between(t,3.05,5.15)',drawtext=fontfile='$fontRegular':text='Incoming stings + evasive flight + a multi-hit boss':fontsize=29:fontcolor=0xDDECEF:x=304:y=914:enable='between(t,3.05,5.15)'[s2]"
    "[s2]drawbox=x=250:y=790:w=1420:h=192:color=0x071219@0.9:t=fill:enable='between(t,6.05,8.25)',drawbox=x=250:y=790:w=12:h=192:color=0xFFD84F:t=fill:enable='between(t,6.05,8.25)',drawtext=fontfile='$fontBold':text='DODGE. PULSE. SURVIVE.':fontsize=68:fontcolor=white:x=300:y=820:enable='between(t,6.05,8.25)',drawtext=fontfile='$fontRegular':text='Captain Vesper takes three direct sonic hits.':fontsize=29:fontcolor=0xDDECEF:x=304:y=914:enable='between(t,6.05,8.25)'[s3]"
    "[s3]drawbox=x=250:y=790:w=1420:h=192:color=0x071219@0.9:t=fill:enable='between(t,8.9,11.15)',drawbox=x=250:y=790:w=12:h=192:color=0xFFD84F:t=fill:enable='between(t,8.9,11.15)',drawtext=fontfile='$fontBold':text='THE STORM RUN.':fontsize=68:fontcolor=white:x=300:y=820:enable='between(t,8.9,11.15)',drawtext=fontfile='$fontRegular':text='Boost through rain + lightning + moving wind':fontsize=29:fontcolor=0xDDECEF:x=304:y=914:enable='between(t,8.9,11.15)'[s4]"
    "[s4]drawbox=x=250:y=790:w=1420:h=192:color=0x071219@0.94:t=fill:enable='between(t,11.7,14.25)',drawbox=x=250:y=790:w=12:h=192:color=0xFFD84F:t=fill:enable='between(t,11.7,14.25)',drawtext=fontfile='$fontBold':text='BLOOD LOGIC + THREE.JS WORLD':fontsize=61:fontcolor=0xFFD84F:x=300:y=822:enable='between(t,11.7,14.25)',drawtext=fontfile='$fontRegular':text='Nectar Flight v1.0 | Play free at the link in the post':fontsize=29:fontcolor=white:x=304:y=914:enable='between(t,11.7,14.25)'[out]"
) -join ';'

& ffmpeg -y -i $flight -i $boss -i $storm -filter_complex $filter -map '[out]' -an `
    -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags '+faststart' $silent
if ($LASTEXITCODE -ne 0) { throw 'Live gameplay edit failed.' }

$audio = Join-Path $build 'live-teaser-audio.wav'
$duration = 14.4
$tone = "aevalsrc=0.027*(sin(2*PI*110*t)+0.7*sin(2*PI*164.81*t)+0.48*sin(2*PI*220*t)):s=48000:d=$duration"
$noise = "anoisesrc=color=pink:duration=$duration`:sample_rate=48000:amplitude=0.13"
$audioFilter = "[0:a]lowpass=f=1500,tremolo=f=2.25:d=0.55,afade=t=in:st=0:d=0.35,afade=t=out:st=13.25:d=1.1[music];[1:a]highpass=f=4000,volume='if(lt(mod(t,0.444),0.035),0.12*exp(-mod(t,0.444)*75),0)':eval=frame[beat];[music][beat]amix=inputs=2:normalize=0,alimiter=limit=0.86[out]"
& ffmpeg -y -f lavfi -i $tone -f lavfi -i $noise -filter_complex $audioFilter -map '[out]' -c:a pcm_s16le $audio
if ($LASTEXITCODE -ne 0) { throw 'Audio render failed.' }

& ffmpeg -y -i $silent -i $audio -map '0:v:0' -map '1:a:0' -c:v copy -c:a aac `
    -b:a 192k -shortest -movflags '+faststart' $output
if ($LASTEXITCODE -ne 0) { throw 'Final teaser mux failed.' }

Write-Output $output
