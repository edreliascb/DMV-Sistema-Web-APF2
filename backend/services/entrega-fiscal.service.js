'use strict';
// Borrador de incorporación separado de los emisores y documentos históricos.
const crypto=require('node:crypto');
const p=require('./empresa-perfil.service');
const sol=require('./sol-seguro.service');
const MAX_CERT=512*1024;
const err=p.error;
const consulta=(...args)=>require('../config/db').ejecutarConsulta(...args);
function base(){return {...Object.fromEntries(Object.keys(p.defaults({})).map(k=>[k,''])),ruc:p.RUC_DMV,razon_social:'DMV SUMINISTROS E INGENIERIA S.A.C.',serie_factura:'F001',serie_boleta:'B001'};}
function publico(datos){const f=base();if(datos?.fiscal?.ruc===p.RUC_DMV)for(const k of Object.keys(f))if(typeof datos.fiscal[k]==='string')f[k]=datos.fiscal[k];return f;}
function llave(env=process.env){if(!sol.disponible(env))throw err('El responsable técnico debe configurar la llave privada de cifrado.',503);return Buffer.from(env.DMV_SOL_ENCRYPTION_KEY,'hex');}
function validarCertificado(cert){
 if(!cert||typeof cert.archivo!=='string'||typeof cert.clave!=='string'||cert.clave.length>256||cert.clave.length===0||cert.archivo.length>Math.ceil(MAX_CERT/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(cert.archivo))throw err('Certificado o contraseña inválidos (máximo 512 KiB).');
 const bytes=Buffer.from(cert.archivo,'base64');if(!bytes.length||bytes.length>MAX_CERT||bytes.toString('base64')!==cert.archivo)throw err('Archivo PKCS#12 inválido.');
 try{
  const forge=require('node-forge');const obj=forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.createBuffer(bytes.toString('binary'))),false,cert.clave);
  const bags=oid=>obj.getBags({bagType:oid})[oid]||[];
  const keys=[...bags(forge.pki.oids.pkcs8ShroudedKeyBag),...bags(forge.pki.oids.keyBag)].filter(b=>b.key);
  if(keys.length!==1)throw Error();
  const key=crypto.createPrivateKey(forge.pki.privateKeyToPem(keys[0].key));if(key.asymmetricKeyType!=='rsa')throw Error();
  const certs=bags(forge.pki.oids.certBag).filter(b=>b.cert).map(b=>new crypto.X509Certificate(forge.pki.certificateToPem(b.cert)));
  const matches=certs.filter(c=>c.checkPrivateKey(key));if(matches.length!==1)throw Error();const c=matches[0];
  const desde=new Date(c.validFrom),hasta=new Date(c.validTo);if(!(desde<=new Date()&&new Date()<=hasta))throw Error();
  return {huella:c.fingerprint256,desde:desde.toISOString(),hasta:hasta.toISOString()};
 }catch{throw err('No se pudo validar el PKCS#12: comprueba contraseña, vigencia y pareja de claves RSA. No se ha verificado la identidad tributaria.',400);}
}
function cifrarCert(cert,env=process.env){const meta=validarCertificado(cert);const iv=crypto.randomBytes(12);const c=crypto.createCipheriv('aes-256-gcm',llave(env),iv);c.setAAD(Buffer.from('DMV-CERT-ENTREGA-v1:'+p.RUC_DMV));const data=Buffer.concat([c.update(JSON.stringify({archivo:cert.archivo,clave:cert.clave}),'utf8'),c.final()]);return {v:1,iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),data:data.toString('base64'),meta};}
function abrirCert(blob,env=process.env){try{if(blob?.v!==1)throw Error();const d=crypto.createDecipheriv('aes-256-gcm',llave(env),Buffer.from(blob.iv,'base64'));d.setAAD(Buffer.from('DMV-CERT-ENTREGA-v1:'+p.RUC_DMV));d.setAuthTag(Buffer.from(blob.tag,'base64'));return JSON.parse(Buffer.concat([d.update(Buffer.from(blob.data,'base64')),d.final()]).toString('utf8'));}catch{throw err('No se puede descifrar el certificado. Revisa la llave privada original.',503);}}
function preparar(body,actual={},env=process.env){const fiscal=p.validarFiscal(body?.fiscal,{});if(fiscal.ruc!==p.RUC_DMV)throw err('Solo se permite configurar el RUC de DMV.',409);const datos={fiscal};if(body.sol!==undefined)datos.sol_cifrado=sol.cifrar(body.sol,p.RUC_DMV,env);else if(actual.sol_cifrado)datos.sol_cifrado=actual.sol_cifrado;if(body.certificado!==undefined)datos.cert_cifrado=cifrarCert(body.certificado,env);else if(actual.cert_cifrado)datos.cert_cifrado=actual.cert_cifrado;return datos;}
function verificar(datos,env=process.env){p.validarFiscal(datos?.fiscal,{});if(datos.fiscal.ruc!==p.RUC_DMV)throw err('Emisor distinto de DMV',409);if(!datos.sol_cifrado||!datos.cert_cifrado)throw err('Guarda primero usuario SOL y certificado.',409);sol.descifrar(datos.sol_cifrado,p.RUC_DMV,env);return validarCertificado(abrirCert(datos.cert_cifrado,env));}
async function leer(){const r=await consulta(`IF OBJECT_ID(N'dbo.DmvEntregaFiscal',N'U') IS NOT NULL EXEC(N'SELECT datos,version FROM dbo.DmvEntregaFiscal WHERE id=1');`);return r[0]?{datos:JSON.parse(r[0].datos),version:r[0].version}:{datos:{},version:0};}
async function guardar(datos,version,id){if(!Number.isSafeInteger(version)||version<0)throw err('Recarga la configuración');await consulta(`SET XACT_ABORT ON; BEGIN TRAN; DECLARE @lock int; EXEC @lock=sp_getapplock @Resource=N'DmvEntregaFiscalSchema', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000; IF @lock<0 THROW 51000,'Configuracion ocupada',1; IF OBJECT_ID(N'dbo.DmvEntregaFiscal',N'U') IS NULL CREATE TABLE dbo.DmvEntregaFiscal(id int NOT NULL PRIMARY KEY CHECK(id=1),datos nvarchar(max) NOT NULL CHECK(ISJSON(datos)=1),version int NOT NULL,actualizado_por int NOT NULL,actualizado_en datetime2 NOT NULL DEFAULT SYSUTCDATETIME()); COMMIT;`);const r=await consulta(`SET NOCOUNT ON; SET XACT_ABORT ON; BEGIN TRAN; DECLARE @d nvarchar(max)=?, @v int=?, @u int=?, @a int; SELECT @a=version FROM dbo.DmvEntregaFiscal WITH(UPDLOCK,HOLDLOCK) WHERE id=1; IF ISNULL(@a,0)<>@v BEGIN ROLLBACK; SELECT 0 AS ok; RETURN; END; IF @a IS NULL INSERT dbo.DmvEntregaFiscal(id,datos,version,actualizado_por) VALUES(1,@d,1,@u); ELSE UPDATE dbo.DmvEntregaFiscal SET datos=@d,version=version+1,actualizado_por=@u,actualizado_en=SYSUTCDATETIME() WHERE id=1; COMMIT; SELECT 1 AS ok;`,[JSON.stringify(datos),version,id]);if(!r[0]?.ok)throw err('Otro administrador modificó la configuración. Recarga.',409);}
function bloquearEmision(){throw err('Producción pendiente de habilitación. No se permite firmar ni transmitir documentos tributarios.',403);}
module.exports={base,publico,preparar,verificar,leer,guardar,validarCertificado,cifrarCert,abrirCert,bloquearEmision,MAX_CERT};
