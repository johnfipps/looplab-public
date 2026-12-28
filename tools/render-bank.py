"""Build original mono instrument samples. Requires numpy, scipy and ffmpeg."""
import numpy as np
from scipy.signal import butter,sosfilt
import subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'dist/listen'
rng=np.random.default_rng(2048)
rate=48000
def filt(x,f,kind='lowpass'):
    return sosfilt(butter(2,f,btype=kind,fs=rate,output='sos'),x)
def render(name,n,level):
    v=[.2,.56,1][level]
    secs={'kick':.85,'snare':.55,'closed':.25,'crash':2.3}.get(name,2.8)
    t=np.arange(round(rate*secs))/rate
    noise=rng.standard_normal(len(t))
    exp=np.exp
    def tone(freq,detune=0):
        return np.sin(2*np.pi*freq*t*(1+detune))
    d=rng.uniform(.977,1.023)
    if name=='kick':
        x=np.sin(2*np.pi*(49*d*t+(2+v)*(1-exp(-t*55))))*exp(-6*t)
        x=np.tanh((1+v)*x)+(.05+.17*v)*filt(noise,5500)*exp(-220*t)
    elif name=='snare':
        x=sum(a*tone(f*d)*exp(-t*b) for a,f,b in [(1,183,22),(.43,321,29),(.2,463,34)])
        x+=filt(filt(noise,1150,'highpass'),4200+4700*v)*(.72+v)*exp(-t*12)
    elif name in ('closed','crash'):
        hat=name=='closed'
        decay=39 if hat else 2.35
        metal=sum(tone(rng.uniform(2700,10400))*.058*exp(-t*rng.uniform(1,9)) for _ in range(29))
        hiss=filt(filt(noise,5100 if hat else 3100,'highpass'),6500+4000*v)
        x=(metal+hiss*(.9+v))*exp(-t*decay)*(1+.14*tone(17*d))
    else:
        f=440*2**((n-69)/12)
        x=np.zeros_like(t)
        if name=='epiano':
            phase=2*np.pi*f*t
            x=np.sin(phase+(.09+.86*v)*np.sin(phase*2.002)*exp(-t*5))
            x+=.075*v*tone(f*4.98)*exp(-t*21)+.15*tone(f*1.002)
            x=np.tanh(x*(.73+.52*v))*exp(-t*1.36)*(1+.06*tone(4.9))
            x=filt(x,max(2.1*f,1250+850*v))*np.minimum(t/.007,1)
        else:
            piano=name=='piano'
            bass=name=='pbass'
            fuzz=name=='fuzzguitar'
            for k in range(1,min(43,int(10400/f)+1)):
                freq=f*k*np.sqrt(1+(0.00011 if piano else .000017)*k*k)
                a=np.sin(np.pi*k*(.134 if piano else .21))/k**(.88 if bass else .68)
                wave=tone(freq)
                if piano: wave+=.45*tone(freq,.0013)+.32*tone(freq,-.00083)
                decay=(1.24 if piano else .73 if fuzz else 1.64)+k*(.24 if piano else .33)
                x+=a*wave*exp(-t*decay-k*(1-v)*.29)
            x+=filt(noise,3500)*exp(-t*105)*((.003+.012*v) if bass else (.016+.12*v))
            if fuzz or name=='eguitar':
                if fuzz:
                    # Bias the clipper and emphasize upper mids before the cabinet.
                    drive=(x+.52*filt(x,820,'highpass'))*(8+18*v)
                    x=np.clip(drive+.16*np.tanh(drive*drive),-1,1)
                else:
                    x=np.tanh(x*(1.2+1.75*v))
                x=filt(filt(x,95,'highpass'),4450 if fuzz else 5500)
                x+=(.42 if fuzz else .17)*filt(x,[1250,2200],'bandpass')
            if bass:
                # Roll off the pluck and damp the ringing upper partials.
                x=filt(np.tanh(x*1.35),max(f*1.5,520+660*v))
                x*=np.minimum(t/.012,1)*exp(-.72*t)
            if piano:x+=.047*tone(f*2.004)*exp(-t*1.3)
    x*=np.minimum(t/.001,1)*np.clip((secs-t)/.065,0,1)**2
    rms=np.mean(x[:9600]**2)**.5
    x*=min(.21/rms,.85/max(abs(x)))
    return np.pad(x,(0,round(.05*rate)))
for bank in ['drums','pbass','piano','epiano','eguitar','fuzzguitar']:
    keys=[(k,60) for k in ['kick','snare','closed','crash']] if bank=='drums' else [(bank,n) for n in range(36,85,12)]
    samples=np.concatenate([render(k,n,l) for k,n in keys for l in range(3) for r in range(3 if bank=='drums' else 1)])
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-ar','24000','-c:a','libvorbis','-q:a','5',str(out/(bank+'.ogg'))],input=samples.astype('<f4').tobytes(),check=True)
