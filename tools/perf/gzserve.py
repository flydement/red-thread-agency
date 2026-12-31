# Static server that gzips text like GitHub Pages does. python3 gzserve.py <port> <dir>
import gzip,http.server,os,sys
class H(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        p=self.translate_path(self.path)
        if os.path.isdir(p): p=os.path.join(p,'index.html')
        if 'gzip' in self.headers.get('Accept-Encoding','') and os.path.isfile(p) and p.endswith(('.js','.css','.html','.mjs','.json','.svg')):
            data=gzip.compress(open(p,'rb').read(),6)
            self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Encoding','gzip');self.send_header('Content-Length',str(len(data)));self.end_headers()
            import io;return io.BytesIO(data)
        return super().send_head()
    def log_message(self,*a):pass
os.chdir(sys.argv[2]);http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
