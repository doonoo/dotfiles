#!/usr/bin/env bash
# usage: aurora.sh <duration> <out> [extra ffmpeg output args]
P=20   # loop length in seconds (everything moves on sin/cos with this period -> seamless loop)
A="exp(-(pow(X/W-(0.32+0.18*sin(2*PI*T/$P)),2)*0.9+pow(Y/H-(0.38+0.10*sin(4*PI*T/$P+1)),2)*3.5)/0.22)"
B="exp(-(pow(X/W-(0.68+0.18*sin(2*PI*T/$P+2)),2)*0.9+pow(Y/H-(0.58+0.10*cos(2*PI*T/$P)),2)*3.5)/0.22)"
C="exp(-(pow(X/W-(0.50+0.30*cos(2*PI*T/$P+4)),2)*0.7+pow(Y/H-(0.22+0.07*sin(4*PI*T/$P)),2)*5)/0.16)"
V="0.5+0.5*Y/H"   # slight vignette: darker at the top
R="min(255,17+(150*0.55*$A+110*0.35*$B+116*0.35*$C)*0.85)"
G="min(255,17+(110*0.50*$A+160*0.42*$B+199*0.38*$C)*0.85)"
Bl="min(255,27+(245*0.55*$A+250*0.50*$B+236*0.42*$C)*0.85)"
ffmpeg -loglevel error -y \
  -f lavfi -i "color=c=black:s=480x270:r=30:d=$1,format=gbrp,geq=r='$R':g='$G':b='$Bl'" \
  -f lavfi -i "color=c=black:s=1920x1080:r=30:d=$1,noise=alls=100:allf=0,format=gray,lut=c0='if(gt(val,252),180,0)',gblur=sigma=0.7,format=gbrp" \
  -filter_complex "[0:v]scale=1920:1080:flags=bicubic,gblur=sigma=6,format=gbrp[bg];[bg][1:v]blend=all_mode=screen,format=yuv420p[v]" \
  -map "[v]" "${@:3}" "$2"
