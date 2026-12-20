// Portable read-only handler; upstream hosting access controls are deployment-specific.
const POLICY = [
  "default-src 'none'", "script-src 'self'", "script-src-elem 'self'",
  "script-src-attr 'none'", "style-src 'self'", "style-src-attr 'none'",
  "img-src 'self' data:", "font-src 'self'", "connect-src 'none'",
  "object-src 'none'", "frame-src 'none'", "frame-ancestors 'none'",
  "base-uri 'none'", "form-action 'none'", "worker-src 'none'",
  "manifest-src 'none'", "media-src 'none'",
  "require-trusted-types-for 'script'", "trusted-types 'none'"
].join('; ');
const SECURITY_HEADERS = Object.freeze({
  'Content-Security-Policy': POLICY,
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), accelerometer=(), gyroscope=(), magnetometer=(), bluetooth=(), publickey-credentials-get=(), browsing-topics=()',
  'Strict-Transport-Security':'max-age=31536000',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Cross-Origin-Opener-Policy':'same-origin',
  'Cache-Control':'private, no-store, max-age=0',
  'X-Robots-Tag':'noindex, nofollow, noarchive'
});
function response(body,status,contentType,head=false,extra={}) {
  return new Response(head?null:body,{status,headers:{...SECURITY_HEADERS,'Content-Type':contentType,...extra}});
}
export default {
  async fetch(request) {
    // Never make external requests, look up arbitrary files or use URL input as code.
    const method=request.method.toUpperCase(), head=method==='HEAD';
    if(method!=='GET'&&!head) return response('Method not allowed',405,'text/plain; charset=utf-8',false,{Allow:'GET, HEAD'});
    let path;
    try { path=new URL(request.url).pathname; }
    catch { return response('Bad request',400,'text/plain; charset=utf-8',head); }
    const asset=Object.hasOwn(ASSETS,path)?ASSETS[path]:null;
    if(!asset) return response('Not found',404,'text/plain; charset=utf-8',head);
    return response(asset.body,200,asset.type,head);
  }
};
