// The portal has no cookie-based fallback. Never deliver private lesson code to an empty account.
export const parents=['https://lectorapp.space','https://app-lector-journal.vercel.app'];
export function portalShell(html){
 const raw=html.split('<script>')[1].split('</script>')[0];
 const shell=html.slice(0,html.indexOf('<script>'))+'<script src="/alumno/portal.js"></script></body></html>';
 return {raw,shell};
}
export function linkedSpace(row){
 return Number.isSafeInteger(row?.version)&&row.version>0&&row.data&&typeof row.data==='object'&&!Array.isArray(row.data);
}
