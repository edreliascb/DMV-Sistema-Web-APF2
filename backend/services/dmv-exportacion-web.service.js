'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const local=require('./dmv-respaldos-local.service'),v=require('./dmv-respaldos.service');
const HOST='dmv-sql-ender-br.database.windows.net';
const MAX=local.MAX;
function config(e=process.env){
 if(e.DMV_RESPALDOS_EXPORTAR_LOCAL!=='SI'||e.DB_DATABASE?.trim()!==v.BASE||e.DB_SERVER?.trim().toLowerCase()!==HOST||Number(e.DB_PORT||1433)!==1433)throw Error('Configuración de exportación local no autorizada.');
 const exe=e.DMV_SQLPACKAGE_EXE||'',dir=e.DMV_RESPALDOS_DIRECTORIO||'';
 if(!path.isAbsolute(exe)||path.basename(exe).toLowerCase()!=='sqlpackage.exe'||!path.isAbsolute(dir)||!e.DB_USER?.trim()||!e.DB_PASSWORD)throw Error('Falta configurar SqlPackage o el directorio privado.');
 return {exe,dir,user:e.DB_USER.trim(),password:e.DB_PASSWORD};
}
function allowed(req,e=process.env){return local.local(req,e)&&e.DMV_RESPALDOS_EXPORTAR_LOCAL==='SI';}
function checkContext(c){if(c?.base!==v.BASE||Number(c.motor)!==5||![HOST,'dmv-sql-ender-br'].includes(String(c.servidor).toLowerCase()))throw Error('Origen SQL no autorizado.');}
function args(c,file){return ['/Action:Export','/SourceServerName:'+HOST+',1433','/SourceDatabaseName:'+v.BASE,'/SourceUser:'+c.user,'/SourcePassword:'+c.password,'/SourceEncryptConnection:True','/SourceTrustServerCertificate:False','/TargetFile:'+file,'/OverwriteFiles:False','/Quiet:True'];}
function execute(exe,a){return new Promise((resolve,reject)=>{const env={...process.env};for(const k of Object.keys(env))if(/PASSWORD|SECRET|TOKEN|API_KEY|DB_USER/i.test(k))delete env[k];const child=spawn(exe,a,{shell:false,windowsHide:true,stdio:'ignore',env});const timer=setTimeout(()=>child.kill(),30*60*1000);child.once('error',()=>{clearTimeout(timer);reject(Error('No se pudo iniciar SqlPackage.'));});child.once('close',code=>{clearTimeout(timer);code===0?resolve():reject(Error('SqlPackage no completó la exportación. Revisa permisos, conectividad y espacio.'));});});}
let state={estado:'INACTIVO'},approved=null;
function status(req){if(!allowed(req))return {habilitado:false,estado:'BLOQUEADO',mensaje:'Exportación web local deshabilitada.'};try{config();}catch(e){return {habilitado:false,estado:'BLOQUEADO',mensaje:e.message};}return {habilitado:true,...state};}
function approvedEnv(){return approved?{...process.env,DMV_RESPALDOS_ARCHIVO:approved.file,DMV_RESPALDOS_SHA256:approved.sha}:process.env;}
async function start(req,q){if(!allowed(req))throw Error('Exportación local no autorizada.');if(req.body?.confirmacion!=='SIN_ESCRITURAS')throw Error('Confirma que se suspendieron todas las escrituras.');if(state.estado==='EN_PROCESO')throw Error('Ya hay una exportación en proceso.');const c=config();state={estado:'EN_PROCESO',mensaje:'Preparando exportación de Azure SQL…'};approved=null;let file;
 try{const [ctx]=await q(v.CONTEXT);checkContext(ctx);const root=await fs.realpath(path.resolve(__dirname,'../..'));const dir=await fs.realpath(c.dir);const rel=path.relative(root,dir);if(rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)))throw Error('El directorio debe estar fuera del proyecto.');const st=await fs.stat(c.exe);if(!st.isFile())throw Error('SqlPackage no disponible.');const name=`${v.BASE}_WEB_${new Date().toISOString().replace(/[:.]/g,'-')}_${crypto.randomBytes(8).toString('hex')}.bacpac`;file=path.join(dir,name);
 }catch(e){state={estado:'ERROR',mensaje:'No se pudo preparar la exportación. Revisa configuración y origen SQL.'};throw Error(state.mensaje);}
 // Only after authorization and fixed-source checks; no SQL writes are executed here.
 void (async()=>{try{await execute(c.exe,args(c,file));const h=await fs.open(file,'r');let size,sha;try{const st=await h.stat();size=st.size;if(!st.isFile()||size<1||size>MAX)throw Error('Tamaño no admitido.');const hash=crypto.createHash('sha256');for await(const chunk of h.createReadStream({start:0,autoClose:false}))hash.update(chunk);sha=hash.digest('hex');}finally{await h.close();}approved={file,sha};state={estado:'LISTO',mensaje:'Exportación terminada. Actualiza y descarga el archivo autorizado.'};console.info('[DMV exportación] archivo generado:',path.basename(file));}catch{await fs.rm(file,{force:true}).catch(()=>{});state={estado:'ERROR',mensaje:'Exportación no completada o archivo supera 128 MiB. Revisa SqlPackage, permisos, espacio y tamaño.'};}})();
 return {estado:'EN_PROCESO'};
}
module.exports={config,allowed,checkContext,args,status,start,approvedEnv};
