"""Trim, filter, normalize and crossfade externally generated bus sound recordings.
Usage: python tools/prepare_audio.py combined.wav diesel.wav buzzer.wav
"""
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly
out=Path(__file__).resolve().parents[1]/'assets'/'audio'
out.mkdir(parents=True,exist_ok=True)
def write(src,name,start,end,loop=False):
 fs,raw=wavfile.read(src);x=raw.astype(np.float64)/32768
 if x.ndim==2:x=x.mean(axis=1)
 x=x[round(start*fs):round(end*fs)]
 # Remove subsonic noise for laptop/tablet speakers, preserve the recording's audible character.
 x=sosfiltfilt(butter(2,42 if loop else 110,fs=fs,btype='highpass',output='sos'),x)
 x=resample_poly(x,1,2);fs//=2
 if loop:
  n=round(fs*.08);f=np.linspace(0,1,n);x=np.concatenate((x[n:-n],x[-n:]*(1-f)+x[:n]*f))
 else:
  n=min(round(fs*.02),len(x)//4);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
 rms=np.sqrt(np.mean(x*x));target=10**((-18 if loop else -16)/20)
 x*=min(target/max(rms,1e-8),.88/max(abs(x)))
 wavfile.write(out/(name+'.wav'),fs,np.int16(x*32767))
 print(name,len(x)/fs,round(20*np.log10(np.sqrt(np.mean(x*x))),1),'dBFS')
write(sys.argv[1],'urbanway',.85,4.55,True)
write(sys.argv[2],'ikarus',.4,4.5,True)
write(sys.argv[3],'buzzer',0,1.67)
write(sys.argv[1],'request',13.99,14.96)
