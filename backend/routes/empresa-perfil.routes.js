const router=require('express').Router();
const rateLimit=require('express-rate-limit');
const {verificarToken,permitirRoles}=require('../middleware/auth.middleware');
const {ejecutarConsulta}=require('../config/db');
const p=require('../services/empresa-perfil.service');
const secretos=require('../services/sol-seguro.service');
const entrega=require('../services/entrega-fiscal.service');
const {verificarNumeroMeta}=require('../services/whatsapp.service');
router.use(verificarToken,permitirRoles('ADMINISTRADOR'));
router.use(async(req,res,next)=>{try{const rows=await ejecutarConsulta(`SELECT u.id_usuario FROM dbo.Usuarios u JOIN dbo.Roles r ON r.id_rol=u.id_rol WHERE u.id_usuario=? AND u.estado=1 AND r.estado=1 AND r.nombre_rol='ADMINISTRADOR'`,[req.usuario.id_usuario]);if(!rows.length)return res.status(403).json({success:false,mensaje:'Administrador activo requerido'});next();}catch{res.status(503).json({success:false,mensaje:'No se pudo validar el permiso'});}});
const handler=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){res.status(e.status||500).json({success:false,mensaje:e.status?e.message:'No se pudo completar la configuración. Revisa permisos SQL Server.'});}};
function httpsRequerido(req){if(!req.secure && !(['localhost','127.0.0.1','::1'].includes(req.hostname)&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)))throw p.error('Utiliza HTTPS para editar la configuración fiscal',403);}
router.get('/',handler(async(req,res)=>{
 const data=await p.leer(), draft=await entrega.leer(), documentos=await p.hayDocumentos();
 res.set('Cache-Control','no-store').json({success:true,fiscal:entrega.publico(draft.datos),versionFiscal:draft.version,numero:data.whatsapp?.numero||'',versionWhatsApp:data.versionWhatsApp,bloqueado:false,documentos,emisorCorrecto:true,rucEsperado:p.RUC_DMV,modoEdicion:true,modoProduccion:false,modo:'PRODUCCIÓN · PENDIENTE',emisionHabilitada:false,legadoAjeno:!p.emisorCorrecto(data.fiscal),credenciales:{sol:Boolean(draft.datos.sol_cifrado),cifrado:secretos.disponible(),certificado:Boolean(draft.datos.cert_cifrado),certificadoVigencia:draft.datos.cert_cifrado?.meta?.hasta||null,meta:Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID&&process.env.WHATSAPP_ACCESS_TOKEN)}});
}));
router.put('/fiscal',rateLimit({windowMs:60000,limit:6,standardHeaders:'draft-7',legacyHeaders:false}),handler(async(req,res)=>{
 httpsRequerido(req);const actual=await entrega.leer();const datos=entrega.preparar(req.body||{},actual.datos);await entrega.guardar(datos,req.body?.version,req.usuario.id_usuario);
 res.set('Cache-Control','no-store').json({success:true,mensaje:'Configuración privada guardada como borrador de producción. Emisión bloqueada; no se envió nada a SUNAT.'});
}));
router.post('/fiscal/verificar',rateLimit({windowMs:60000,limit:5,standardHeaders:'draft-7',legacyHeaders:false}),handler(async(req,res)=>{
 httpsRequerido(req);const actual=await entrega.leer();const certificado=entrega.verificar(actual.datos);res.set('Cache-Control','no-store').json({success:true,mensaje:'Validación local correcta: campos, descifrado y certificado vigente con clave correspondiente. No comprueba RUC del certificado, confianza, revocación ni acceso SOL en SUNAT. Emisión bloqueada.',certificado});
}));
router.put('/whatsapp',handler(async(req,res)=>{const numero=p.normalizarNumero(req.body?.numero);await p.guardar('whatsapp',{numero},req.body?.version,req.usuario.id_usuario);res.json({success:true,mensaje:'Número de empresa guardado. La vinculación con Meta debe verificarse.'});}));
router.post('/whatsapp/verificar',rateLimit({windowMs:60000,limit:5,standardHeaders:'draft-7',legacyHeaders:false}),handler(async(req,res)=>{const data=await p.leer();if(!data.whatsapp?.numero)throw p.error('Guarda primero el número de la empresa');const r=await verificarNumeroMeta(data.whatsapp.numero);res.json({success:true,coincide:r.coincide,numero_meta:r.numero_meta,mensaje:r.coincide?'El número coincide con el Phone Number ID de Meta. No se envió ningún mensaje.':'El número de Meta no coincide. Configura el Phone Number ID correcto en Render.'});}));
module.exports=router;
