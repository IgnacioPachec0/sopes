# Genera los SVG de marca de Sopes en public/brand a partir de companero.svg (uso: python3 scripts/brand/generar.py)
import re, os, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
OUT='public/brand/'
FONT='/tmp/Nunito.ttf'
if not os.path.exists(FONT):
    urllib.request.urlretrieve('https://github.com/google/fonts/raw/main/ofl/nunito/Nunito%5Bwght%5D.ttf', FONT)
src=open(OUT+'companero.svg').read()
defs=re.search(r'<defs>.*?</defs>',src,re.S).group(0)
body=re.sub(r'<svg[^>]*>|</svg>|<defs>.*?</defs>','',src,flags=re.S).strip()
def font(w):
    f=instantiateVariableFont(TTFont(FONT),{'wght':w}); return f.getGlyphSet(),f.getBestCmap(),f['hmtx'],f['head'].unitsPerEm
F8=font(800); F7=font(700)
def word(F,text,x0,base,size):
    gs,cmap,hmtx,upm=F; sc=size/upm; x=x0; ds=[]
    for ch in text:
        g=cmap.get(ord(ch))
        if not g: x+=size*0.3; continue
        pen=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.'))
        gs[g].draw(TransformPen(pen,(sc,0,0,-sc,x,base))); ds.append(pen.getCommands()); x+=hmtx[g][0]*sc
    return ' '.join(ds),x
def mascot(b,x,y,s): return f'<g transform="translate({x:.2f} {y:.2f}) scale({s})">{b}</g>'
def mono(b,c): return re.sub(r'fill="url\(#g.\)"',f'fill="{c}"',b)
def wordmark_inner(ct,b,dfs):
    d1,x=word(F8,'s',0,100,96); ms=0.56; mx=x+3-ms
    d2,xe=word(F8,'pes',mx+153*ms+3,100,96)
    return round(xe+4), f'{dfs}<path fill="{ct}" d="{d1}"/>{mascot(b,mx,100-137*ms+3,ms)}<path fill="{ct}" d="{d2}"/>'
def wordmark(ct,b,dfs,name):
    W,inner=wordmark_inner(ct,b,dfs)
    open(OUT+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 124" fill="none" role="img" aria-label="Sopes">{inner}</svg>')
wordmark('#F8FAFC',body,defs,'logo-color.svg')
wordmark('#0B0F17',body,defs,'logo-light.svg')
wordmark('#F8FAFC',mono(body.replace('#F8FAFC','#TMPTMP'),'#F8FAFC').replace('#F59E0B','#F8FAFC').replace('#TMPTMP','#0B0F17'),'','logo-mono-white.svg')
wordmark('#0B0F17',mono(body,'#0B0F17').replace('stroke="#F8FAFC"','stroke="#FFFFFF"').replace('fill="#F8FAFC"','fill="#FFFFFF"').replace('#F59E0B','#0B0F17'),'','logo-mono-dark.svg')
def icon(name,scale,rx):
    s=512*scale/160; off=(512-160*s)/2
    open(OUT+name,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" role="img" aria-label="Sopes">{defs}<rect width="512" height="512" rx="{rx}" fill="#0B0F17"/>{mascot(body,off,off+6*s,s)}</svg>')
icon('app-icon.svg',0.86,112); icon('app-icon-maskable.svg',0.72,0)
# banner para el README
W,H=1280,420; lw,inner=wordmark_inner('#F8FAFC',body,defs); s=1.6
t1,w1=word(F7,'Tu plata, clara. En pesos y en dólares MEP.',0,0,34)
t2,w2=word(F7,'Gastos · Inversiones · Patrimonio',0,0,22)
open(OUT+'banner.svg','w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="none" role="img" aria-label="Sopes: tu plata, clara"><defs><radialGradient id="glow" cx="50%" cy="38%" r="55%"><stop stop-color="#10B981" stop-opacity="0.22"/><stop offset="1" stop-color="#10B981" stop-opacity="0"/></radialGradient></defs><rect width="{W}" height="{H}" rx="24" fill="#0B0F17"/><rect width="{W}" height="{H}" rx="24" fill="url(#glow)"/><g transform="translate({(W-lw*s)/2:.1f} 50) scale({s})">{inner}</g><path transform="translate({(W-w1)/2:.1f} 300)" fill="#F8FAFC" d="{t1}"/><path transform="translate({(W-w2)/2:.1f} 350)" fill="#94A3B8" d="{t2}"/></svg>''')
# muestras para el README: cada logo sobre su fondo, para que se vean igual en el tema claro y el oscuro de GitHub
for name,bg in (('logo-color','#0B0F17'),('logo-light','#F8FAFC'),('logo-mono-white','#0B0F17'),('logo-mono-dark','#FFFFFF')):
    svg=open(f'{OUT}{name}.svg').read()
    vw=int(re.search(r'viewBox="0 0 (\d+) 124"',svg).group(1))
    inner=svg[svg.index('>')+1:-len('</svg>')]
    open(f'{OUT}muestra-{name}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 220" fill="none" role="img" aria-label="Sopes"><rect x="1" y="1" width="478" height="218" rx="20" fill="{bg}" stroke="#94A3B8" stroke-opacity="0.35"/><g transform="translate({(480-vw)/2:.1f} 48)">{inner}</g></svg>')
# paleta para el README
for c in ('10B981','6366F1','F59E0B','0B0F17'):
    open(f'{OUT}paleta-{c}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48" viewBox="0 0 96 48" role="img" aria-label="#{c}"><rect x="1" y="1" width="94" height="46" rx="10" fill="#{c}" stroke="#94A3B8" stroke-opacity="0.35"/></svg>')
print('ok')
