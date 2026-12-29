export const origin='https://bxrofvzuvjxefpjcplof.supabase.co';
export async function appOwner(auth,key,request=fetch,verified=()=>{}){
 if(!key||!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(auth||''))return null;
 const res=await request(origin+'/auth/v1/user',{headers:{authorization:auth,apikey:key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(7000)});
 if([401,403].includes(res.status))return null;
 if(!res.ok)throw Error('auth unavailable');
 const user=await res.json();
 if(user.email_confirmed_at&&!user.is_anonymous&&typeof user.email==='string')verified(user.email);
 return user.email_confirmed_at&&!user.is_anonymous&&/^[0-9a-f-]{36}$/i.test(user.id)?user.id:null;
}
