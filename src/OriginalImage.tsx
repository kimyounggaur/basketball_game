import type React from 'react';
const cells:Record<string,number> = {"mara": 0, "niko": 1, "eli": 2, "tess": 3, "theo": 4, "ona": 5};
export default function OriginalImage({src,style,...props}: React.ImgHTMLAttributes<HTMLImageElement>){
 const key=String(src||'').split('/').pop()?.split('.')[0]||'';const index=cells[key];
 if(index===undefined)return <img src={src} style={style} {...props}/>;
 return <img {...props} src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E" style={{...style,backgroundImage:'url(/art/original-atlas.png)',backgroundSize:'300% 200%',backgroundPosition:`${(index%3)/2*100}% ${Math.floor(index/3)/1*100}%`,backgroundRepeat:'no-repeat',backgroundColor:'#f3e9d1'}}/>;
}
