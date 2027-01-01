$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$captureRoot = Join-Path $PSScriptRoot 'captures-live'
$build = Join-Path $PSScriptRoot '.build'
$soundtrack = Join-Path $PSScriptRoot 'nectar-flight-linkedin-teaser.mp4'
$reelOutput = Join-Path $PSScriptRoot 'nectar-flight-instagram-reel.mp4'
$storyOutput = Join-Path $PSScriptRoot 'nectar-flight-instagram-story.mp4'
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
    $target = Join-Path $build ("ig-{0}.mp4" -f $take.Name)
    & ffmpeg -y -framerate $fps -i (Join-Path $source 'live-%05d.jpg') `
        -t $take.Duration -vf 'fps=30,scale=1280:720,setsar=1' -an `
        -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p $target
    if ($LASTEXITCODE -ne 0) { throw "Failed to prepare $($take.Name) Instagram take." }
}

$flight = Join-Path $build 'ig-flight.mp4'
$boss = Join-Path $build 'ig-boss.mp4'
$storm = Join-Path $build 'ig-storm.mp4'

$scene0 = "[0:v]split=2[b0][f0];[b0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.32:saturation=0.72[bg0];[f0]scale=960:540[fg0];[bg0][fg0]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[v0]"
$scene1 = "[1:v]split=2[b1][f1];[b1]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.32:saturation=0.72[bg1];[f1]scale=960:540[fg1];[bg1][fg1]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[v1]"
$scene2 = "[2:v]split=2[b2][f2];[b2]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.32:saturation=0.72[bg2];[f2]scale=960:540[fg2];[bg2][fg2]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[v2]"

$reelFilter = @(
    $scene0
    $scene1
    $scene2
    '[v0][v1][v2]concat=n=3:v=1:a=0[base]'
    "[base]drawbox=x=90:y=282:w=900:h=178:color=0x071219@0.86:t=fill:enable='between(t,0,2.75)',drawtext=fontfile='$fontBold':text='ONE PROMPT.':fontsize=74:fontcolor=0xFFD84F:x=(w-text_w)/2:y=302:enable='between(t,0,2.75)',drawtext=fontfile='$fontBold':text='A PLAYABLE GAME.':fontsize=62:fontcolor=white:x=(w-text_w)/2:y=382:enable='between(t,0,2.75)'[r1]"
    "[r1]drawbox=x=90:y=305:w=900:h=118:color=0x071219@0.86:t=fill:enable='between(t,2.8,5.75)',drawtext=fontfile='$fontBold':text='REAL BOSS COMBAT.':fontsize=62:fontcolor=white:x=(w-text_w)/2:y=330:enable='between(t,2.8,5.75)'[r2]"
    "[r2]drawbox=x=90:y=305:w=900:h=118:color=0x071219@0.86:t=fill:enable='between(t,5.8,8.55)',drawtext=fontfile='$fontBold':text='DODGE. PULSE. SURVIVE.':fontsize=52:fontcolor=white:x=(w-text_w)/2:y=336:enable='between(t,5.8,8.55)'[r3]"
    "[r3]drawbox=x=90:y=305:w=900:h=118:color=0x071219@0.86:t=fill:enable='between(t,8.6,11.5)',drawtext=fontfile='$fontBold':text='RACE THE STORM.':fontsize=64:fontcolor=white:x=(w-text_w)/2:y=328:enable='between(t,8.6,11.5)'[r4]"
    "[r4]drawbox=x=90:y=280:w=900:h=190:color=0x071219@0.9:t=fill:enable='between(t,11.5,14.4)',drawtext=fontfile='$fontBold':text='BUILT WITH BLOOD.':fontsize=62:fontcolor=0xFFD84F:x=(w-text_w)/2:y=305:enable='between(t,11.5,14.4)',drawtext=fontfile='$fontRegular':text='Original game + public v1.0 release':fontsize=32:fontcolor=white:x=(w-text_w)/2:y=402:enable='between(t,11.5,14.4)'[r5]"
    "[r5]drawbox=x=120:y=1125:w=760:h=88:color=0x071219@0.9:t=fill:enable='between(t,11.5,14.4)',drawbox=x=120:y=1125:w=9:h=88:color=0xFFD84F:t=fill:enable='between(t,11.5,14.4)',drawtext=fontfile='$fontBold':text='PLAY FREE  |  LINK IN BIO':fontsize=34:fontcolor=white:x=(w-text_w)/2:y=1151:enable='between(t,11.5,14.4)',setsar=1[video]"
    '[3:a]anull[audio]'
) -join ';'

& ffmpeg -y -i $flight -i $boss -i $storm -i $soundtrack -filter_complex $reelFilter `
    -map '[video]' -map '[audio]' -t 14.4 -c:v libx264 -preset medium -crf 18 `
    -pix_fmt yuv420p -c:a aac -b:a 192k -movflags '+faststart' $reelOutput
if ($LASTEXITCODE -ne 0) { throw 'Instagram Reel render failed.' }

$storyFilter = @(
    "[0:v]trim=start=0:end=2.3,setpts=PTS-STARTPTS,split=2[sb0][sf0];[sb0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.34:saturation=0.7[sbg0];[sf0]scale=960:540[sfg0];[sbg0][sfg0]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[sv0]"
    "[1:v]trim=start=0.4:end=3.4,setpts=PTS-STARTPTS,split=2[sb1][sf1];[sb1]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.34:saturation=0.7[sbg1];[sf1]scale=960:540[sfg1];[sbg1][sfg1]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[sv1]"
    "[2:v]trim=start=0.4:end=3.1,setpts=PTS-STARTPTS,split=2[sb2][sf2];[sb2]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=28:5,eq=brightness=-0.34:saturation=0.7[sbg2];[sf2]scale=960:540[sfg2];[sbg2][sfg2]overlay=60:525,drawbox=x=58:y=523:w=964:h=544:color=0xFFD84F@0.9:t=4[sv2]"
    '[sv0][sv1][sv2]concat=n=3:v=1:a=0[storybase]'
    "[storybase]drawbox=x=90:y=282:w=900:h=178:color=0x071219@0.88:t=fill:enable='between(t,0,2.3)',drawtext=fontfile='$fontBold':text='ONE PROMPT':fontsize=78:fontcolor=0xFFD84F:x=(w-text_w)/2:y=302:enable='between(t,0,2.3)',drawtext=fontfile='$fontBold':text='STARTED THIS.':fontsize=68:fontcolor=white:x=(w-text_w)/2:y=386:enable='between(t,0,2.3)'[q1]"
    "[q1]drawbox=x=90:y=282:w=900:h=178:color=0x071219@0.88:t=fill:enable='between(t,2.3,5.3)',drawtext=fontfile='$fontBold':text='THEN IT BECAME':fontsize=62:fontcolor=white:x=(w-text_w)/2:y=305:enable='between(t,2.3,5.3)',drawtext=fontfile='$fontBold':text='A REAL GAME.':fontsize=70:fontcolor=0xFFD84F:x=(w-text_w)/2:y=386:enable='between(t,2.3,5.3)'[q2]"
    "[q2]drawbox=x=90:y=282:w=900:h=178:color=0x071219@0.9:t=fill:enable='between(t,5.3,8)',drawtext=fontfile='$fontBold':text='WOULD YOU PLAY IT?':fontsize=60:fontcolor=white:x=(w-text_w)/2:y=330:enable='between(t,5.3,8)'[q3]"
    "[q3]drawbox=x=120:y=1125:w=760:h=88:color=0x071219@0.92:t=fill:enable='between(t,5.3,8)',drawbox=x=120:y=1125:w=9:h=88:color=0xFFD84F:t=fill:enable='between(t,5.3,8)',drawtext=fontfile='$fontBold':text='PLAY THE DEMO':fontsize=40:fontcolor=0xFFD84F:x=(w-text_w)/2:y=1145:enable='between(t,5.3,8)',setsar=1[storyvideo]"
    '[3:a]asplit=3[sa0][sa1][sa2]'
    '[sa0]atrim=start=0:end=2.3,asetpts=PTS-STARTPTS[sound0]'
    '[sa1]atrim=start=3.2:end=6.2,asetpts=PTS-STARTPTS[sound1]'
    '[sa2]atrim=start=9:end=11.7,asetpts=PTS-STARTPTS[sound2]'
    '[sound0][sound1][sound2]concat=n=3:v=0:a=1[storyaudio]'
) -join ';'

& ffmpeg -y -i $flight -i $boss -i $storm -i $soundtrack -filter_complex $storyFilter `
    -map '[storyvideo]' -map '[storyaudio]' -t 8 -c:v libx264 -preset medium -crf 18 `
    -pix_fmt yuv420p -c:a aac -b:a 192k -movflags '+faststart' $storyOutput
if ($LASTEXITCODE -ne 0) { throw 'Instagram Story render failed.' }

Write-Output $reelOutput
Write-Output $storyOutput
