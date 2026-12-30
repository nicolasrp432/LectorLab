import {screenAccess} from './rehearsal.js';
import {updateWatch} from './course.js';
import {validState,studentHeaders} from './student.js';

const reply=(body,status=200)=>Response.json(body,{status,headers:studentHeaders});

// Each verified order has a distinct Durable Object. A single transaction compares
// the previous revision and commits the new state. No customer identifiers are stored.
export class StudentState {
  constructor(ctx){this.storage=ctx.storage}
  async fetch(req){
    const owner=req.headers.get('x-reader');
    if(!owner)return reply({error:'access'},403);
    const input=req.method==='POST'?await req.json().catch(()=>null):null;
    if(new URL(req.url).pathname==='/rehearsal'){
      const access=await this.storage.transaction(txn=>screenAccess(txn,input));
      return reply(access||{error:'inactive'},access?200:403)
    }
    if(new URL(req.url).pathname==='/watch'){
      const {body,status}=await this.storage.transaction(async txn=>{
        const row=await txn.get('watch')||{last:null,items:{}};
        if(req.method==='GET')return {body:row};
        const next=updateWatch(row,input);
        if(!next)return {body:{error:'invalid'},status:422};
        if(next.conflict)return {body:row,status:409};
        await txn.put('watch',next);
        return {body:next};
      });
      return reply(body,status);
    }
    if(req.method==='POST'){
      if(!input||input.owner!==owner)return reply({error:'account'},403);
      if(!validState(input.data))return reply({error:'input'},422);
    }else if(req.method!=='GET')return reply({error:'method'},405);
    const result=await this.storage.transaction(async txn=>{
      const row=(await txn.get('profile'))||{version:0,data:{}};
      if(!input)return {body:row};
      if(row.version!==input.version)return {body:row,status:409};
      await txn.put('profile',{version:row.version+1,data:input.data});
      return {body:{version:row.version+1}};
    });
    return reply({owner,...result.body},result.status);
  }
}
