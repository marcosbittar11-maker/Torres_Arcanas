#!/bin/bash
set -eu
mkdir -p assets
if [[ ${1:-} != --parts ]]; then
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
fi

# ./atlas.sh --parts preserva todos os recortes da primeira versão.
# Cada caixa inclui uma margem transparente para a filtragem bilinear.
function parts {
  local file=generated_images/parts-$1.png id=$2 pair
  shift 2
  for pair; do
    convert "$file" -crop "${pair#*:}" +repage -channel A -level 10%,99% +channel \
      -resize 256x256 -quality 90 "assets/p${id}_${pair%:*}.webp"
  done
}
parts lupus 0 head:341x285+28+54 chest:336x280+386+58 hips:320x261+746+73 tail:301x229+1117+84 \
  backArm:205x292+63+391 arm:237x295+426+387 leg:203x294+791+386 backLeg:226x282+1156+386 \
  weapon:163x357+103+706 cape:337x247+365+771 ear:200x259+806+761 backEar:205x225+1160+774
# Íris tem uma única túnica. A sobreposição fica atrás do cinto.
parts iris 1 head:384x320+32+37 chest:317x220+538+17 hips:326x176+580+200 tail:390x292+1004+70 \
  backArm:347x150+21+463 arm:343x152+420+472 leg:183x278+840+418 backLeg:210x276+1189+417 \
  weapon:111x357+136+713 cape:395x275+367+773 ear:204x253+856+773 backEar:199x253+1194+773
parts granito 2 head:411x375+72+82 chest:471x477+540+35 backArm:364x485+1081+25 \
  arm:329x453+81+532 leg:312x391+569+562 backLeg:344x385+1099+569
parts bambu 6 head:329x302+14+115 chest:269x272+355+139 hips:270x219+645+177 tail:306x243+930+134 \
  arm:246x329+19+493 backArm:215x309+366+502 leg:196x331+662+497 backLeg:214x337+977+491 \
  hat:507x276+13+892 weapon:670x65+564+985
parts nival 5 head:377x310+112+29 chest:331x331+602+13 hips:446x273+1016+53 \
  backArm:368x232+52+409 arm:389x236+464+405 leg:204x271+918+386 backLeg:216x254+1256+386 \
  weapon:409x260+56+724 hat:467x272+510+718 cape:451x286+1026+714
parts morcegos 4 arm:695x540+25+77 chest:473x636+855+24 backArm:694x527+1452+78
