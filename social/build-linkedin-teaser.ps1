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
        -t $take.Duration -vf 'fps=30,scale=1600:900,setsar=1,pad=1920:1080:160:0:color=0x071219' -an `
        -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p $target
    if ($LASTEXITCODE -ne 0) { throw "Failed to prepare $($take.Name) take." }
}

$silent = Join-Path $build 'live-teaser-silent.mp4'
$flight = Join-Path $build 'take-flight.mp4'
$boss = Join-Path $build 'take-boss.mp4'
$storm = Join-Path $build 'take-storm.mp4'

$filter = @(
    '[0:v][1:v][2:v]concat=n=3:v=1:a=0[base]'
    '[base]drawbox=x=0:y=900:w=1920:h=180:color=0x071219:t=fill,drawbox=x=160:y=900:w=1600:h=5:color=0xFFD84F:t=fill[matte]'
    "[matte]drawtext=fontfile='$fontBold':text='ONE PROMPT STARTED IT.':fontsize=50:fontcolor=white:x=190:y=922:enable='between(t,0.2,2.45)',drawtext=fontfile='$fontRegular':text='Then the prototype had to become a real game.':fontsize=24:fontcolor=0xDDECEF:x=194:y=995:enable='between(t,0.2,2.45)'[s1]"
    "[s1]drawtext=fontfile='$fontBold':text='REAL COMBAT.':fontsize=50:fontcolor=white:x=190:y=922:enable='between(t,3.05,5.15)',drawtext=fontfile='$fontRegular':text='Incoming stings + evasive flight + a multi-hit boss':fontsize=24:fontcolor=0xDDECEF:x=194:y=995:enable='between(t,3.05,5.15)'[s2]"
    "[s2]drawtext=fontfile='$fontBold':text='DODGE. PULSE. SURVIVE.':fontsize=50:fontcolor=white:x=190:y=922:enable='between(t,6.05,8.25)',drawtext=fontfile='$fontRegular':text='Captain Vesper takes three direct sonic hits.':fontsize=24:fontcolor=0xDDECEF:x=194:y=995:enable='between(t,6.05,8.25)'[s3]"
    "[s3]drawtext=fontfile='$fontBold':text='THE STORM RUN.':fontsize=50:fontcolor=white:x=190:y=922:enable='between(t,8.9,11.15)',drawtext=fontfile='$fontRegular':text='Boost through rain + lightning + moving wind':fontsize=24:fontcolor=0xDDECEF:x=194:y=995:enable='between(t,8.9,11.15)'[s4]"
    "[s4]drawtext=fontfile='$fontBold':text='BLOOD LOGIC + THREE.JS WORLD':fontsize=48:fontcolor=0xFFD84F:x=190:y=922:enable='between(t,11.7,14.25)',drawtext=fontfile='$fontRegular':text='Nectar Flight v1.0 | Play free at the link in the post':fontsize=24:fontcolor=white:x=194:y=995:enable='between(t,11.7,14.25)'[out]"
) -join ';'

& ffmpeg -y -i $flight -i $boss -i $storm -filter_complex $filter -map '[out]' -an `
    -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags '+faststart' $silent
if ($LASTEXITCODE -ne 0) { throw 'Live gameplay edit failed.' }

$audio = Join-Path $build 'live-teaser-audio.wav'
$duration = 14.4
$music = "aevalsrc=0.027*(sin(2*PI*110*t)+0.7*sin(2*PI*164.81*t)+0.48*sin(2*PI*220*t)):s=48000:d=$duration"
$beat = "anoisesrc=color=pink:duration=$duration`:sample_rate=48000:amplitude=0.13"
$wings = "aevalsrc=0.02*(sin(2*PI*145*t)+0.35*sin(2*PI*290*t))*(0.72+0.28*sin(2*PI*28*t)):s=48000:d=$duration"
$wind = "anoisesrc=color=pink:duration=$duration`:sample_rate=48000:amplitude=0.18"
$ring = 'sine=frequency=850:duration=0.24:sample_rate=48000'
$pulse = 'sine=frequency=780:duration=0.42:sample_rate=48000'
$sting = 'aevalsrc=0.055*(sin(2*PI*120*t)+0.32*sin(2*PI*240*t)):s=48000:d=0.16'
$beacon = 'sine=frequency=820:duration=0.24:sample_rate=48000'
$dew = 'sine=frequency=1180:duration=0.38:sample_rate=48000'
$thunder = 'aevalsrc=0.07*(sin(2*PI*55*t)+0.35*sin(2*PI*82*t))*exp(-3*t):s=48000:d=0.8'
$audioFilter = @(
    "[0:a]lowpass=f=1500,tremolo=f=2.25:d=0.55,afade=t=in:st=0:d=0.35,afade=t=out:st=13.25:d=1.1,volume=0.55[music]"
    "[1:a]highpass=f=4000,volume='if(lt(mod(t,0.444),0.035),0.12*exp(-mod(t,0.444)*75),0)':eval=frame[beat]"
    '[2:a]lowpass=f=950,volume=0.8[wings]'
    "[3:a]highpass=f=650,lowpass=f=6200,volume='if(gt(between(t,0,2.8)+between(t,8.6,14.4),0),0.16,0.035)':eval=frame[wind]"
    '[4:a]volume=0.42,afade=t=out:st=0.12:d=0.12,adelay=750[ring]'
    '[5:a]volume=0.52,afade=t=out:st=0.2:d=0.22,asplit=4[p0][p1][p2][p3]'
    '[p0]adelay=4300[pd0]'
    '[p1]adelay=5600[pd1]'
    '[p2]adelay=6900[pd2]'
    '[p3]adelay=8100[pd3]'
    '[6:a]asplit=5[g0][g1][g2][g3][g4]'
    '[g0]adelay=3500[gd0]'
    '[g1]adelay=4600[gd1]'
    '[g2]adelay=5700[gd2]'
    '[g3]adelay=6800[gd3]'
    '[g4]adelay=7900[gd4]'
    '[7:a]volume=0.45,afade=t=out:st=0.12:d=0.12,adelay=9500[beacon]'
    '[8:a]volume=0.38,afade=t=out:st=0.22:d=0.15,adelay=12800[dew]'
    '[9:a]adelay=11100[thunder]'
    '[music][beat][wings][wind][ring][pd0][pd1][pd2][pd3][gd0][gd1][gd2][gd3][gd4][beacon][dew][thunder]amix=inputs=17:normalize=0,volume=3.8,alimiter=limit=0.88,pan=stereo|c0=c0|c1=c0[out]'
) -join ';'
& ffmpeg -y -f lavfi -i $music -f lavfi -i $beat -f lavfi -i $wings -f lavfi -i $wind `
    -f lavfi -i $ring -f lavfi -i $pulse -f lavfi -i $sting -f lavfi -i $beacon `
    -f lavfi -i $dew -f lavfi -i $thunder -filter_complex $audioFilter -map '[out]' `
    -t $duration -c:a pcm_s16le $audio
if ($LASTEXITCODE -ne 0) { throw 'Audio render failed.' }

& ffmpeg -y -i $silent -i $audio -map '0:v:0' -map '1:a:0' -c:v copy -c:a aac `
    -b:a 192k -shortest -movflags '+faststart' $output
if ($LASTEXITCODE -ne 0) { throw 'Final teaser mux failed.' }

Write-Output $output
