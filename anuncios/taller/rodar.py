# FILM=film.html python3 rodar.py stills carpeta t1 t2 ... | python3 rodar.py video salida.mp4 desde hasta
import http.server,threading,functools,sys,subprocess,os
from playwright.sync_api import sync_playwright
A=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(A));FILM=os.environ['FILM']
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if s.path.startswith('/_f'):
            b=open(os.path.join(A,FILM),'rb').read();s.send_response(200);s.send_header('Content-Type','text/html; charset=utf-8');s.end_headers();s.wfile.write(b)
        else: super().do_GET()
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1080,'height':1920});g.on('pageerror',lambda e:print('ERROR',e));g.goto(f'http://127.0.0.1:{sv.server_port}/_f');g.evaluate('document.fonts.ready');g.wait_for_timeout(600)
    if sys.argv[1]=='stills':
        for t in sys.argv[3:]: g.evaluate(f'irA({t})');g.screenshot(path=f'{sys.argv[2]}/st_{float(t):05.2f}.jpg',type='jpeg',quality=80)
    else:
        out=sys.argv[2];a,z=map(float,sys.argv[3:5]);tmp=out[:-4]+'.tmp.mp4'
        f=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',tmp],stdin=subprocess.PIPE)
        for i in range(round(a*30),round(z*30)):
            g.evaluate(f'irA({i/30})');f.stdin.write(g.screenshot(type='jpeg',quality=92))
        f.stdin.close()
        if f.wait()==0: os.rename(tmp,out)
    b.close()
