#!/bin/bash
set -eu
mkdir -p assets
convert generated_images/exec-6b* -quality 94 assets/map.webp
convert generated_images/exec-f8* -crop 1416x1024+48+0 +repage -resize 720x -quality 94 assets/logo.webp
convert generated_images/exec-15* -crop 4x2@ +repage -shave 4x4 -resize 320x -quality 92 assets/c%d.webp
convert generated_images/exec-fc* -crop 2x2@ +repage -shave 6x6 -resize 220x -quality 92 assets/a%d.webp
function split_sheet {
  file=$1; size=$2; shift 2
  for pair; do
    convert generated_images/exec-"$file"* -crop "${pair#*:}" +repage -resize "${size}x${size}" -quality 93 assets/"${pair%:*}".webp
  done
}
split_sheet f9 152 cup:400x367+22+33 crown:368x344+445+41 swords:347x352+872+43 deck:390x342+16+439 book:441x332+413+457 mana:287x367+909+432 watch:331x430+44+811 
split_sheet 16 380 t0:536x620+84+0 t1:327x531+781+90 t2:536x617+83+629 t3:328x531+780+715
split_sheet b9 192 u0:507x500+7+8 u1:490x497+522+6 u2:513x489+1014+13 u4:508x358+2+578
# Handle the offset between the two rightmost silhouettes
convert generated_images/exec-b9* -crop 509x490+513+525 +repage -channel A -fx 'i>480&&j>200 ? 0 : a' +channel -resize 192x192 -quality 93 assets/u5.webp
convert generated_images/exec-b9* -crop 538x479+996+537 +repage -channel A -fx 'i<26&&j<188 ? 0 : a' +channel -resize 192x192 -quality 93 assets/u6.webp
