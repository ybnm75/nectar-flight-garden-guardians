$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $PSScriptRoot '.build'
$output = Join-Path $PSScriptRoot 'nectar-flight-linkedin-teaser.mp4'
$fontBold = 'C\:/Windows/Fonts/segoeuib.ttf'
$fontRegular = 'C\:/Windows/Fonts/segoeui.ttf'

New-Item -ItemType Directory -Force -Path $build | Out-Null

$scenes = @(
    @{ Image = 'web/media/gameplay-preview.png'; Main = 'ONE PROMPT STARTED IT.'; Sub = 'A childhood idea became a playable prototype.'; Phase = '0.0' },
    @{ Image = 'social/story-preview.png'; Main = 'THEN IT NEEDED A WORLD.'; Sub = 'Characters + missions + a four-chapter story'; Phase = '0.8' },
    @{ Image = 'web/media/gameplay-preview.png'; Main = 'FLIGHT. EXPLORATION. GAMEPLAY.'; Sub = 'Boosting + pollen combos + dynamic weather'; Phase = '1.6' },
    @{ Image = 'social/boss-preview.png'; Main = 'AND REAL GAME LOGIC.'; Sub = 'Projectile combat + health + a multi-hit boss'; Phase = '2.4' },
    @{ Image = 'web/media/gameplay-preview.png'; Main = 'BUILT WITH BLOOD + THREE.JS'; Sub = 'Fast checks + tested logic | Play free at the link in post'; Phase = '3.2' }
)

for ($i = 0; $i -lt $scenes.Count; $i++) {
    $scene = $scenes[$i]
    $source = Join-Path $root $scene.Image
    $target = Join-Path $build ("scene-{0}.mp4" -f ($i + 1))
    $mainColor = if ($i -eq 4) { '0xFFD84F' } else { 'white' }
    $filter = @(
        "scale=2048:1152"
        "setsar=1"
        "crop=1920:1080:x='(iw-ow)/2+20*sin(t*0.45+$($scene.Phase))':y='(ih-oh)/2+10*cos(t*0.37+$($scene.Phase))'"
        "drawbox=x=0:y=0:w=iw:h=ih:color=0x071219@0.12:t=fill"
        "drawbox=x=96:y=732:w=1728:h=244:color=0x071219@0.94:t=fill"
        "drawbox=x=96:y=732:w=12:h=244:color=0xFFD84F@1.0:t=fill"
        "drawtext=fontfile='$fontBold':text='$($scene.Main)':fontsize=70:fontcolor=${mainColor}:x=145:y=775:shadowcolor=black@0.8:shadowx=4:shadowy=4"
        "drawtext=fontfile='$fontRegular':text='$($scene.Sub)':fontsize=31:fontcolor=0xDDECEF:x=149:y=884:shadowcolor=black@0.8:shadowx=3:shadowy=3"
        "fade=t=in:st=0:d=0.18"
        "fade=t=out:st=3.78:d=0.22"
        "fps=30"
        "format=yuv420p"
    ) -join ','

    $arguments = @(
        '-y', '-loop', '1', '-i', $source, '-t', '4',
        '-vf', $filter, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', $target
    )
    & ffmpeg @arguments
    if ($LASTEXITCODE -ne 0) { throw "Scene $($i + 1) failed to render." }
}

$silent = Join-Path $build 'teaser-silent.mp4'
$sceneFiles = 1..5 | ForEach-Object { Join-Path $build ("scene-{0}.mp4" -f $_) }
$concatArgs = @('-y')
foreach ($sceneFile in $sceneFiles) { $concatArgs += @('-i', $sceneFile) }
$concatArgs += @(
    '-filter_complex', '[0:v][1:v][2:v][3:v][4:v]concat=n=5:v=1:a=0[v]',
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', $silent
)
& ffmpeg @concatArgs
if ($LASTEXITCODE -ne 0) { throw 'Scene assembly failed.' }

$audio = Join-Path $build 'teaser-audio.wav'
$tone = 'aevalsrc=0.025*(sin(2*PI*110*t)+0.72*sin(2*PI*164.81*t)+0.52*sin(2*PI*220*t)):s=48000:d=20'
$noise = 'anoisesrc=color=pink:duration=20:sample_rate=48000:amplitude=0.12'
$audioFilter = "[0:a]lowpass=f=1400,tremolo=f=2:d=0.45,afade=t=in:st=0:d=0.6,afade=t=out:st=18.7:d=1.3[music];[1:a]highpass=f=4200,volume='if(lt(mod(t,0.5),0.04),0.1*exp(-mod(t,0.5)*70),0)':eval=frame[beat];[music][beat]amix=inputs=2:normalize=0,alimiter=limit=0.85[out]"
& ffmpeg -y -f lavfi -i $tone -f lavfi -i $noise -filter_complex $audioFilter -map '[out]' -c:a pcm_s16le $audio
if ($LASTEXITCODE -ne 0) { throw 'Audio render failed.' }

& ffmpeg -y -i $silent -i $audio -map '0:v:0' -map '1:a:0' -c:v copy -c:a aac -b:a 192k -shortest -movflags '+faststart' $output
if ($LASTEXITCODE -ne 0) { throw 'Final mux failed.' }

Write-Output $output
