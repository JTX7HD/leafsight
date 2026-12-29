import { useEffect, useState, type RefObject } from 'react';
import { CheckCircle2, Focus } from 'lucide-react';
import { useTranslation } from '../../i18n/i18nContext';

const hints = {
  frame: ['Centre one leaf in the frame', 'ഒരു ഇല നടുവിൽ വയ്ക്കുക', 'एक पत्ती को बीच में रखें'],
  closer: ['Move closer to the leaf', 'ഇലയോട് അടുത്തേക്ക് നീങ്ങുക', 'पत्ती के और पास जाएँ'],
  dark: ['Too dark · Find more light', 'വെളിച്ചം കുറവാണ്', 'अँधेरा है, ज़्यादा रोशनी में जाएँ'],
  light: ['Too bright · Avoid glare', 'വെളിച്ചം കൂടുതലാണ്', 'तेज़ रोशनी से बचें'],
  steady: ['Hold steady', 'ക്യാമറ അനക്കരുത്', 'फ़ोन स्थिर रखें'],
  focus: ['Hold still and let the camera focus', 'ഇലയിൽ ഫോക്കസ് ചെയ്യുക', 'फ़ोन स्थिर रखें और फ़ोकस होने दें'],
  ready: ['Ready to capture', 'ഫോട്ടോ എടുക്കാം', 'फ़ोटो लेने के लिए तैयार'],
};
type Hint = keyof typeof hints;
const side = 64;

// These inexpensive cues describe the preview only. They never gate capture
// or replace the leaf detector and quality checks run after taking the photo.
function inspect(pixels: Uint8ClampedArray, previous: Float32Array, first: boolean): Hint {
  let light=0, change=0, edges=0, foliage=0, centre=0, glare=0;
  for(let y=0;y<side;y++) for(let x=0;x<side;x++){
    const i=y*side+x;
    const r=pixels[4*i],g=pixels[4*i+1],b=pixels[4*i+2];
    const l=.299*r+.587*g+.114*b;
    light+=l;
    if(l>246) glare++;
    change+=Math.abs(l-previous[i]);
    previous[i]=l;
    if(x && y) edges+=Math.abs(l-previous[i-1])+Math.abs(l-previous[i-side]);
    // Include yellowing leaves. Treat colour as a framing hint, never a diagnosis.
    if(g>b*1.13 && g>r*.79 && g-b>11) {
      foliage++;
      if(x>=16 && x<48 && y>=16 && y<48) centre++;
    }
  }
  const count=side*side;
  if(light/count<53)return 'dark';
  if(light/count>218 || glare/count>.32)return 'light';
  if(first)return 'frame';
  if(change/count>13)return 'steady';
  if(centre<100)return 'frame';
  if(foliage/count<.21)return 'closer';
  if(edges/count<5)return 'focus';
  return 'ready';
}

export function CameraGuide({video}:{video:RefObject<HTMLVideoElement|null>}) {
  const {locale}=useTranslation();
  const [hint,setHint]=useState<Hint>('frame');
  useEffect(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=side;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    const buffer=new Float32Array(side*side);
    let first=true, last:Hint='frame';
    const timer=window.setInterval(()=>{
      const v=video.current;
      if(!v || document.hidden || v.readyState<2 || !v.videoWidth)return;
      const s=Math.min(v.videoWidth,v.videoHeight);
      try {
        ctx.drawImage(v,(v.videoWidth-s)/2,(v.videoHeight-s)/2,s,s,0,0,side,side);
        const next=inspect(ctx.getImageData(0,0,side,side).data,buffer,first);
        if(next===last || next==='steady')setHint(next);
        first=false;
        last=next;
      } catch { window.clearInterval(timer); setHint('frame'); }
    },260);
    return ()=>window.clearInterval(timer);
  },[video]);
  const ready=hint==='ready';
  const Icon=ready?CheckCircle2:Focus;
  return <div className="pointer-events-none absolute inset-0 flex flex-col items-center">
    <div role="status" className={`mt-3 mx-2 px-3 py-2 text-sm text-center rounded-2xl font-semibold flex gap-2 items-center ${ready?'bg-lime text-ink':'bg-black/75 text-white'}`}>
      <Icon size={18} className="shrink-0"/>{hints[hint][locale==='ml'?1:locale==='hi'?2:0]}
    </div>
    <div className={`absolute inset-x-[16%] top-[19%] bottom-[24%] rounded-[40%] border-2 ${ready?'border-lime':'border-dashed border-white/80'}`}/>
  </div>;
}
