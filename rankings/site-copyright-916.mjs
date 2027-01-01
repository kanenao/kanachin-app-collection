// Consistent, non-overlay copyright on direct user-facing HTML pages.
// Keep markup independent of page scripts, external assets and runtime data.
export const COPYRIGHT_TEXT916='© 2026-2027 KANACHINLIVE AI RANKING. All rights reserved.';
export const COPYRIGHT_FOOTER916='<footer id="kanachinCopyright916" aria-label="著作権表示" style="display:block;position:static;box-sizing:border-box;clear:both;grid-column:1/-1;flex:0 0 auto;width:100%;min-width:0;max-width:100%;text-align:center;padding:14px 10px;margin:12px 0 0;color:#53657a;background:#f4f7fb;border-top:1px solid #d9e2eb;font:12px/1.5 system-ui,sans-serif;overflow-wrap:anywhere">© 2026-2027 <strong>KANACHINLIVE AI RANKING</strong>. All rights reserved.</footer>';
const hasNotice=html=>html.includes('id="kanachinCopyright916"')||/(?:©|&copy;|&#169;|&#xA9;)\s*2026-2027\s*(?:<strong[^>]*>|<b[^>]*>)?\s*KANACHINLIVE AI RANKING\s*(?:<\/strong>|<\/b>)?\.\s*All rights reserved\./i.test(html);
export function appendSiteCopyright916(html){
 if(typeof html!=='string'||!html.trim()||hasNotice(html))return html;
 // HTML fragments used by older admin/diagnostic views can intentionally omit
 // body/html close tags. Append after their existing main content.
 const directBody=html.lastIndexOf('</body>'),directHtml=html.lastIndexOf('</html>');
 const at=directBody>=0?directBody:directHtml>=0?directHtml:([...html.matchAll(/<\/body\s*>/gi)].at(-1)?.index??[...html.matchAll(/<\/html\s*>/gi)].at(-1)?.index??-1);
 return at<0?html+COPYRIGHT_FOOTER916:html.slice(0,at)+COPYRIGHT_FOOTER916+html.slice(at);
}
export function eligibleCopyright916(request,response){
 if(request.method==='HEAD'||!response.body||response.status===101||response.status===204||response.status===205||response.status===304||response.status>=300&&response.status<400)return false;
 const u=new URL(request.url),path=u.pathname.toLowerCase(),dest=(request.headers.get('sec-fetch-dest')||'').toLowerCase();
 if(path==='/api'||path.startsWith('/api/')||path.startsWith('/assets/')||dest==='iframe'||dest==='frame'||dest==='embed'||dest==='object')return false;
 if(u.searchParams.get('embed')==='1'||u.searchParams.get('view')==='embed')return false;
 if(!/^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return false;
 // Do not decode or alter a precompressed or partial body. The separately
 // delivered static pages already carry the markup at source.
 const encoding=response.headers.get('content-encoding');return (!encoding||encoding.toLowerCase()==='identity')&&!response.headers.has('content-range');
}
export async function withSiteCopyright916(request,response){
 if(!eligibleCopyright916(request,response))return response;
 const html=await response.text(),body=appendSiteCopyright916(html),headers=new Headers(response.headers);
 // A newly serialized body must not reuse the original byte length or validator.
 if(body!==html){for(const name of ['content-length','etag','content-md5','digest','content-digest'])headers.delete(name);}
 return new Response(body,{status:response.status,statusText:response.statusText,headers});
}
