const { AsyncLocalStorage } = require('node:async_hooks');
const contexto = new AsyncLocalStorage();
const secretos=require('./sol-seguro.service');
const RUC_DMV='20604082570';
const campos = {
 ruc:['SUNAT_RUC',11], razon_social:['SUNAT_RAZON_SOCIAL',180], nombre_comercial:['SUNAT_NOMBRE_COMERCIAL',180],
 direccion:['SUNAT_DIRECCION',250], ubigeo:['SUNAT_UBIGEO',6], departamento:['SUNAT_DEPARTAMENTO',80],
 provincia:['SUNAT_PROVINCIA',80], distrito:['SUNAT_DISTRITO',80], serie_factura:['SUNAT_SERIE_FACTURA',4,'F001'], serie_boleta:['SUNAT_SERIE_BOLETA',4,'B001']
};
const texto=v=>String(v??'').trim();
const error=(mensaje,status=400)=>Object.assign(new Error(mensaje),{status});
function defaults(env=process.env){ return Object.fromEntries(Object.entries(campos).map(([k,[e,,d]])=>[k,texto(env[e]||d||'')])); }
function fiscalPublico(f){const d=defaults();for(const k of Object.keys(campos))if(typeof f?.[k]==='string')d[k]=f[k];return d;}
function fiscal(){return fiscalPublico(contexto.getStore()?.fiscal);}
function solActual(){const f=contexto.getStore()?.fiscal;if(f?.sol_cifrado){if(f.ruc!==RUC_DMV || texto(process.env.SUNAT_RUC)!==f.ruc)throw error('Identidad del emisor no coincide con la configuración SOL',409);return secretos.descifrar(f.sol_cifrado,f.ruc);}return {usuario:texto(process.env.SUNAT_SOL_USUARIO),clave:String(process.env.SUNAT_SOL_CLAVE||'')};}
function emisorCorrecto(f){return texto(process.env.SUNAT_RUC)===RUC_DMV && (!f?.ruc||f.ruc===RUC_DMV);}
function prepararFiscal(body,actual,env=process.env){const datos=validarFiscal(body.fiscal,env);if(datos.ruc!==RUC_DMV||texto(env.SUNAT_RUC)!==RUC_DMV)throw error('Confirma primero el emisor DMV en la configuración privada',409);if(body.sol!==undefined){datos.sol_cifrado=secretos.cifrar(body.sol,datos.ruc,env);}else if(actual?.sol_cifrado){if(actual.ruc!==datos.ruc)throw error('No se pueden reutilizar credenciales de otro emisor',409);datos.sol_cifrado=actual.sol_cifrado;}return datos;}

function telefonoActual(){return contexto.getStore()?.whatsapp?.numero||'';}
function validarFiscal(body,env=process.env){
 if(!body || typeof body!=='object' || Array.isArray(body))throw error('Datos fiscales inválidos');
 const f={}; for(const [k,[,max]] of Object.entries(campos)){
  if(typeof body[k]!=='string') throw error(`Falta ${k}`);
  f[k]=texto(body[k]); if(f[k].length>max||/[\x00-\x1f\x7f]/.test(f[k]))throw error(`Valor inválido: ${k}`);
 }
 for(const k of ['serie_factura','serie_boleta'])f[k]=f[k].toUpperCase();
 if(!/^\d{11}$/.test(f.ruc))throw error('RUC: 11 dígitos');
 const pesos=[5,4,3,2,7,6,5,4,3,2]; const suma=pesos.reduce((s,p,i)=>s+p*Number(f.ruc[i]),0);
 if((11-suma%11)%10!==Number(f.ruc[10]))throw error('Dígito de control del RUC inválido');
 if(env.SUNAT_RUC && texto(env.SUNAT_RUC)!==f.ruc)throw error('El RUC debe coincidir con el emisor configurado en Render',409);
 if(!/^\d{6}$/.test(f.ubigeo))throw error('Ubigeo: 6 dígitos');
 for(const k of ['razon_social','direccion','departamento','provincia','distrito'])if(!f[k])throw error(`Completa ${k}`);
 if(!/^F[A-Z0-9]{3}$/.test(f.serie_factura)||!/^B[A-Z0-9]{3}$/.test(f.serie_boleta))throw error('Series: Fxxx y Bxxx');
 for(const k of ['serie_factura','serie_boleta']){const e=campos[k][0];if(env[e] && texto(env[e]).toUpperCase()!==f[k])throw error('No se puede cambiar una serie configurada en Render',409);}
 return f;
}
function normalizarNumero(v){if(typeof v!=='string'||!/^\+?[0-9 ()-]{8,24}$/.test(v))throw error('Introduce el número internacional, por ejemplo +51 seguido de 9 dígitos');let n=v.replace(/\D/g,'');if(/^9\d{8}$/.test(n))n='51'+n;if(!/^[1-9]\d{7,14}$/.test(n))throw error('Número internacional inválido');if(n.startsWith('51')&&!/^519\d{8}$/.test(n))throw error('Para Perú utiliza +51 y 9 dígitos de celular');return n;}
const modoEdicion=()=>String(process.env.DMV_CONFIG_FISCAL_EDICION||'').toLowerCase()==='true';
const modoProduccion=()=>[process.env.SUNAT_MODE,process.env.GRE_MODE].some(v=>texto(v).toUpperCase()==='PRODUCCION');
const consulta=(...a)=>require('../config/db').ejecutarConsulta(...a);
async function leer(){const rows=await consulta(`IF OBJECT_ID(N'dbo.DmvPerfilEmpresa',N'U') IS NOT NULL EXEC(N'SELECT clave, datos, version FROM dbo.DmvPerfilEmpresa');`);const p={fiscal:null,whatsapp:null,versionFiscal:0,versionWhatsApp:0};for(const r of rows){if(r.clave==='fiscal'){p.fiscal=JSON.parse(r.datos);p.versionFiscal=r.version;}if(r.clave==='whatsapp'){p.whatsapp=JSON.parse(r.datos);p.versionWhatsApp=r.version;}}return p;}
async function asegurar(){await consulta(`SET XACT_ABORT ON; BEGIN TRAN; DECLARE @lock int; EXEC @lock=sp_getapplock @Resource=N'DmvPerfilEmpresaSchema', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000; IF @lock<0 THROW 51000,'Configuracion ocupada',1; IF OBJECT_ID(N'dbo.DmvPerfilEmpresa',N'U') IS NULL CREATE TABLE dbo.DmvPerfilEmpresa(clave varchar(12) NOT NULL PRIMARY KEY CHECK(clave IN ('fiscal','whatsapp')), datos nvarchar(max) NOT NULL CHECK(ISJSON(datos)=1), version int NOT NULL, actualizado_por int NOT NULL, actualizado_en datetime2 NOT NULL DEFAULT SYSUTCDATETIME()); COMMIT;`);}
async function hayDocumentos(){const r=await consulta(`DECLARE @hay bit=0; IF OBJECT_ID(N'dbo.ComprobantesElectronicos',N'U') IS NOT NULL EXEC sp_executesql N'IF EXISTS(SELECT 1 FROM dbo.ComprobantesElectronicos) SET @h=1', N'@h bit OUTPUT', @hay OUTPUT; IF OBJECT_ID(N'dbo.GuiasRemisionElectronicas',N'U') IS NOT NULL EXEC sp_executesql N'IF EXISTS(SELECT 1 FROM dbo.GuiasRemisionElectronicas) SET @h=1', N'@h bit OUTPUT', @hay OUTPUT; IF OBJECT_ID(N'dbo.ResumenesDiariosSUNAT',N'U') IS NOT NULL EXEC sp_executesql N'IF EXISTS(SELECT 1 FROM dbo.ResumenesDiariosSUNAT) SET @h=1', N'@h bit OUTPUT', @hay OUTPUT; SELECT @hay AS hay;`);return Boolean(r[0]?.hay);}
async function guardar(clave,datos,version,id){if(!Number.isSafeInteger(version)||version<0)throw error('Recarga la configuración');await asegurar();const r=await consulta(`SET NOCOUNT ON; SET XACT_ABORT ON; BEGIN TRAN; DECLARE @k varchar(12)=?, @d nvarchar(max)=?, @v int=?, @u int=?, @actual int; SELECT @actual=version FROM dbo.DmvPerfilEmpresa WITH(UPDLOCK,HOLDLOCK) WHERE clave=@k; IF ISNULL(@actual,0)<>@v BEGIN ROLLBACK; SELECT 0 AS ok; RETURN; END; IF @actual IS NULL INSERT dbo.DmvPerfilEmpresa(clave,datos,version,actualizado_por) VALUES(@k,@d,1,@u); ELSE UPDATE dbo.DmvPerfilEmpresa SET datos=@d,version=version+1,actualizado_por=@u,actualizado_en=SYSUTCDATETIME() WHERE clave=@k; COMMIT; SELECT 1 AS ok;`,[clave,JSON.stringify(datos),version,id]);if(!r[0]?.ok)throw error('Otro administrador modificó los datos. Recarga e intenta de nuevo.',409);}
async function contextoPerfil(req,res,next){try{const p=await leer(); if(p.fiscal){for(const k of ['ruc','serie_factura','serie_boleta']){const e=campos[k][0];if(process.env[e] && texto(process.env[e]).toUpperCase()!==p.fiscal[k])throw error('El perfil fiscal no coincide con el RUC o series configuradas',409);}} contexto.run(p,next);}catch(e){res.status(e.status||503).json({success:false,mensaje:e.status?e.message:'No se pudo leer el perfil de empresa'});}}
module.exports={RUC_DMV,emisorCorrecto,prepararFiscal,fiscalPublico,solActual,defaults,fiscal,telefonoActual,validarFiscal,normalizarNumero,modoProduccion,modoEdicion,leer,asegurar,hayDocumentos,guardar,contextoPerfil,contexto,error};
