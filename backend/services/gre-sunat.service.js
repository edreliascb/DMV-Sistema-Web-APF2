const { bloquearEmision } = require('./entrega-fiscal.service');
const { fiscal: perfilFiscal, solActual } = require('./empresa-perfil.service');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const forge = require('node-forge');
const AdmZip = require('adm-zip');
const { SignedXml } = require('xml-crypto');

function x(v) {
  return String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
}
function n(v, d=0) { const z=Number(v); return Number.isFinite(z)?z:d; }
function fecha(v=new Date()) { const d=new Date(v); return Number.isNaN(d.getTime())?new Date().toISOString().slice(0,10):d.toISOString().slice(0,10); }
function hora(v=new Date()) { const d=new Date(v); return Number.isNaN(d.getTime())?'00:00:00':d.toISOString().slice(11,19); }
function absRuta(v) { if(!v) return ''; return path.isAbsolute(v)?v:path.resolve(process.cwd(),v); }

function credencialesSolGRE(){
  // Una pareja explícita GRE tiene prioridad; nunca mezclar una clave con otro usuario.
  if(process.env.GRE_SOL_USUARIO || process.env.GRE_SOL_CLAVE) return {usuario:String(process.env.GRE_SOL_USUARIO||'').trim(),clave:String(process.env.GRE_SOL_CLAVE||'')};
  return solActual();
}
function obtenerConfiguracionGRE() {
  const modo = String(process.env.GRE_MODE || 'VALIDACION_LOCAL').trim().toUpperCase();
  const clientId = String(process.env.GRE_CLIENT_ID || '').trim();
  const certPath = absRuta(process.env.SUNAT_CERT_P12 || '');
  return {
    modo: modo === 'PRODUCCION' ? 'PRODUCCION' : 'VALIDACION_LOCAL',
    ruc: perfilFiscal().ruc,
    razon_social: perfilFiscal().razon_social,
    nombre_comercial: perfilFiscal().nombre_comercial,
    direccion: perfilFiscal().direccion,
    ubigeo: perfilFiscal().ubigeo,
    serie_remitente: String(process.env.GRE_SERIE_REMITENTE || 'T001').trim().toUpperCase(),
    client_id_configurado: Boolean(clientId),
    client_secret_configurado: Boolean(String(process.env.GRE_CLIENT_SECRET || '').trim()),
    sol_usuario_configurado: Boolean(String(credencialesSolGRE().usuario || '').trim()),
    sol_clave_configurada: Boolean(String(credencialesSolGRE().clave || '').trim()),
    certificado_configurado: Boolean(certPath && fs.existsSync(certPath)),
    api_base: String(process.env.GRE_API_BASE || 'https://api-cpe.sunat.gob.pe/v1/contribuyente/gem').replace(/\/$/,''),
    token_scope: String(process.env.GRE_TOKEN_SCOPE || 'https://api-cpe.sunat.gob.pe').trim(),
    token_url: clientId ? `https://api-seguridad.sunat.gob.pe/v1/clientessol/${encodeURIComponent(clientId)}/oauth2/token/` : null,
    integracion_real: true,
    ambiente_pruebas_oficial: false
  };
}

function validarConfiguracionGRE({produccion=false}={}) {
  const c=obtenerConfiguracionGRE();
  const faltantes=[];
  if(!/^\d{11}$/.test(c.ruc)) faltantes.push('SUNAT_RUC');
  if(!c.razon_social) faltantes.push('SUNAT_RAZON_SOCIAL');
  if(!/^\d{6}$/.test(c.ubigeo)) faltantes.push('SUNAT_UBIGEO');
  if(!/^T[A-Z0-9]{3}$/.test(c.serie_remitente)) faltantes.push('GRE_SERIE_REMITENTE');
  if(!c.certificado_configurado) faltantes.push('SUNAT_CERT_P12');
  if(!String(process.env.SUNAT_CERT_PASSWORD||'').trim()) faltantes.push('SUNAT_CERT_PASSWORD');
  if(produccion || c.modo==='PRODUCCION') {
    if(!c.client_id_configurado) faltantes.push('GRE_CLIENT_ID');
    if(!c.client_secret_configurado) faltantes.push('GRE_CLIENT_SECRET');
    if(!c.sol_usuario_configurado) faltantes.push('GRE_SOL_USUARIO');
    if(!c.sol_clave_configurada) faltantes.push('GRE_SOL_CLAVE');
  }
  return {ok:faltantes.length===0, config:c, faltantes};
}

function cargarCertificado() {
  const certPath=absRuta(process.env.SUNAT_CERT_P12||'');
  const password=String(process.env.SUNAT_CERT_PASSWORD||'');
  if(!certPath || !fs.existsSync(certPath)) throw Object.assign(new Error('No se encontró el certificado digital .p12/.pfx.'),{status:409,code:'GRE_CERT_NO_ENCONTRADO'});
  const p12Buffer=fs.readFileSync(certPath);
  const p12Asn1=forge.asn1.fromDer(forge.util.createBuffer(p12Buffer.toString('binary')));
  const p12=forge.pkcs12.pkcs12FromAsn1(p12Asn1,false,password);
  let keyBag=(p12.getBags({bagType:forge.pki.oids.pkcs8ShroudedKeyBag})[forge.pki.oids.pkcs8ShroudedKeyBag]||[])[0];
  if(!keyBag) keyBag=(p12.getBags({bagType:forge.pki.oids.keyBag})[forge.pki.oids.keyBag]||[])[0];
  const certBag=(p12.getBags({bagType:forge.pki.oids.certBag})[forge.pki.oids.certBag]||[])[0];
  if(!keyBag?.key || !certBag?.cert) throw Object.assign(new Error('Certificado PKCS#12 sin clave privada/certificado utilizable.'),{status:409,code:'GRE_CERT_INVALIDO'});
  return {privateKeyPem:forge.pki.privateKeyToPem(keyBag.key),certPem:forge.pki.certificateToPem(certBag.cert)};
}

function construirXMLGRE({guia, items, emisor}) {
  const publico=String(guia.modalidad_transporte)==='01';
  const destinatarioTipo=String(guia.destinatario_tipo_doc||'6');
  const lineas=(items||[]).map((it,i)=>`<cac:DespatchLine>
    <cbc:ID>${i+1}</cbc:ID>
    <cbc:DeliveredQuantity unitCode="${x(it.unidad_medida||'NIU')}">${n(it.cantidad)}</cbc:DeliveredQuantity>
    <cac:OrderLineReference><cbc:LineID>${i+1}</cbc:LineID></cac:OrderLineReference>
    <cac:Item><cbc:Description><![CDATA[${String(it.descripcion||it.producto||'Producto').replaceAll(']]>','] ]>')}]]></cbc:Description><cac:SellersItemIdentification><cbc:ID>${x(it.codigo||'SIN-CODIGO')}</cbc:ID></cac:SellersItemIdentification></cac:Item>
  </cac:DespatchLine>`).join('\n');
  const transportista=publico?`<cac:ShipmentStage><cbc:TransportModeCode listAgencyName="PE:SUNAT">01</cbc:TransportModeCode><cac:CarrierParty><cac:PartyIdentification><cbc:ID schemeID="6">${x(guia.transportista_ruc)}</cbc:ID></cac:PartyIdentification><cac:PartyLegalEntity><cbc:RegistrationName><![CDATA[${guia.transportista_razon_social||''}]]></cbc:RegistrationName></cac:PartyLegalEntity></cac:CarrierParty></cac:ShipmentStage>`:
  `<cac:ShipmentStage><cbc:TransportModeCode listAgencyName="PE:SUNAT">02</cbc:TransportModeCode><cac:TransportMeans><cac:RoadTransport><cbc:LicensePlateID>${x(guia.vehiculo_placa)}</cbc:LicensePlateID></cac:RoadTransport></cac:TransportMeans><cac:DriverPerson><cbc:ID schemeID="${x(guia.conductor_tipo_doc||'1')}">${x(guia.conductor_documento)}</cbc:ID><cbc:FirstName><![CDATA[${guia.conductor_nombres||''}]]></cbc:FirstName><cbc:FamilyName><![CDATA[${guia.conductor_apellidos||''}]]></cbc:FamilyName><cbc:JobTitle>Principal</cbc:JobTitle><cac:IdentityDocumentReference><cbc:ID>${x(guia.conductor_licencia)}</cbc:ID></cac:IdentityDocumentReference></cac:DriverPerson></cac:ShipmentStage>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<DespatchAdvice xmlns="urn:oasis:names:specification:ubl:schema:xsd:DespatchAdvice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
  <ext:UBLExtensions><ext:UBLExtension><ext:ExtensionContent></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID><cbc:CustomizationID>2.0</cbc:CustomizationID>
  <cbc:ID>${x(guia.serie)}-${Number(guia.correlativo)}</cbc:ID><cbc:IssueDate>${fecha(guia.fecha_emision||new Date())}</cbc:IssueDate><cbc:IssueTime>${hora(guia.fecha_emision||new Date())}-05:00</cbc:IssueTime>
  <cbc:DespatchAdviceTypeCode listAgencyName="PE:SUNAT" listName="Tipo de Documento" listURI="urn:pe:gob:sunat:cpe:see:gem:catalogos:catalogo01">09</cbc:DespatchAdviceTypeCode>
  <cbc:Note><![CDATA[${guia.observaciones||''}]]></cbc:Note>
  <cac:Signature><cbc:ID>SignatureDMV</cbc:ID><cac:SignatoryParty><cac:PartyIdentification><cbc:ID>${x(emisor.ruc)}</cbc:ID></cac:PartyIdentification><cac:PartyName><cbc:Name><![CDATA[${emisor.razon_social}]]></cbc:Name></cac:PartyName></cac:SignatoryParty><cac:DigitalSignatureAttachment><cac:ExternalReference><cbc:URI>#SignatureDMV</cbc:URI></cac:ExternalReference></cac:DigitalSignatureAttachment></cac:Signature>
  <cac:DespatchSupplierParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="6">${x(emisor.ruc)}</cbc:ID></cac:PartyIdentification><cac:PartyLegalEntity><cbc:RegistrationName><![CDATA[${emisor.razon_social}]]></cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:DespatchSupplierParty>
  <cac:DeliveryCustomerParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="${x(destinatarioTipo)}">${x(guia.destinatario_documento)}</cbc:ID></cac:PartyIdentification><cac:PartyLegalEntity><cbc:RegistrationName><![CDATA[${guia.destinatario_nombre||''}]]></cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:DeliveryCustomerParty>
  <cac:Shipment><cbc:ID>SUNAT_Envio</cbc:ID><cbc:HandlingCode listAgencyName="PE:SUNAT">${x(guia.motivo_codigo)}</cbc:HandlingCode><cbc:HandlingInstructions><![CDATA[${guia.motivo_descripcion||''}]]></cbc:HandlingInstructions><cbc:GrossWeightMeasure unitCode="KGM">${n(guia.peso_total_kg).toFixed(3)}</cbc:GrossWeightMeasure>${transportista}<cac:Delivery><cac:DeliveryAddress><cbc:ID>${x(guia.punto_llegada_ubigeo)}</cbc:ID><cac:AddressLine><cbc:Line><![CDATA[${guia.punto_llegada_direccion||''}]]></cbc:Line></cac:AddressLine><cac:Country><cbc:IdentificationCode>PE</cbc:IdentificationCode></cac:Country></cac:DeliveryAddress><cac:Despatch><cbc:ActualDespatchDate>${fecha(guia.fecha_inicio_traslado)}</cbc:ActualDespatchDate><cac:DespatchAddress><cbc:ID>${x(guia.punto_partida_ubigeo)}</cbc:ID><cac:AddressLine><cbc:Line><![CDATA[${guia.punto_partida_direccion||''}]]></cbc:Line></cac:AddressLine><cac:Country><cbc:IdentificationCode>PE</cbc:IdentificationCode></cac:Country></cac:DespatchAddress></cac:Despatch></cac:Delivery></cac:Shipment>
${lineas}
</DespatchAdvice>`;
}

function firmarXMLGRE(xml) {
    bloquearEmision();
  const mat=cargarCertificado();
  const sig=new SignedXml({privateKey:mat.privateKeyPem,publicCert:mat.certPem,canonicalizationAlgorithm:'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',signatureAlgorithm:'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256'});
  sig.addReference({xpath:"/*[local-name(.)='DespatchAdvice']",transforms:['http://www.w3.org/2000/09/xmldsig#enveloped-signature','http://www.w3.org/TR/2001/REC-xml-c14n-20010315'],digestAlgorithm:'http://www.w3.org/2001/04/xmlenc#sha256',isEmptyUri:true});
  sig.computeSignature(xml,{prefix:'ds',location:{reference:"//*[local-name(.)='ExtensionContent'][1]",action:'append'}});
  return sig.getSignedXml().replace(/<ds:Signature(\s|>)/,'<ds:Signature Id="SignatureDMV"$1');
}

function empaquetarGRE(nombreBase, xmlFirmado) { const z=new AdmZip(); z.addFile(`${nombreBase}.xml`,Buffer.from(xmlFirmado,'utf8')); return z.toBuffer(); }
function extraerTag(xml,tag) { const m=String(xml||'').match(new RegExp(`<(?:[^:>]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[^:>]+:)?${tag}>`,'i')); return m?m[1].replace(/<[^>]+>/g,'').trim():''; }
function parsearCDR(base64) {
  if(!base64) return null;
  const zip=new AdmZip(Buffer.from(String(base64).replace(/\s+/g,''),'base64'));
  const e=zip.getEntries().find(a=>!a.isDirectory && a.entryName.toLowerCase().endsWith('.xml'));
  if(!e) return {xml:null,codigo:'SIN_XML',descripcion:'CDR sin XML'};
  const xml=e.getData().toString('utf8');
  return {xml,codigo:extraerTag(xml,'ResponseCode')||'',descripcion:extraerTag(xml,'Description')||''};
}

async function obtenerTokenGRE() {
  const c=obtenerConfiguracionGRE();
  const val=validarConfiguracionGRE({produccion:true});
  if(!val.ok) throw Object.assign(new Error(`Configuración GRE incompleta: ${val.faltantes.join(', ')}`),{status:409,code:'GRE_CONFIG_INCOMPLETA'});
  const solUsuario=String(credencialesSolGRE().usuario || '').trim();
  const solClave=String(credencialesSolGRE().clave || '').trim();
  const params=new URLSearchParams({grant_type:'password',scope:c.token_scope,client_id:String(process.env.GRE_CLIENT_ID||''),client_secret:String(process.env.GRE_CLIENT_SECRET||''),username:`${c.ruc}${solUsuario}`,password:solClave});
  const r=await fetch(c.token_url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:params,signal:AbortSignal.timeout(30000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok || !data.access_token) throw Object.assign(new Error(data.error_description||data.msg||`SUNAT OAuth respondió HTTP ${r.status}`),{status:502,code:'GRE_AUTH_ERROR'});
  return data;
}

async function enviarGRE({guia,xml}) {
    bloquearEmision();
  const c=obtenerConfiguracionGRE();
  if(c.modo!=='PRODUCCION') throw Object.assign(new Error('GRE está en VALIDACION_LOCAL. Para transmitir a SUNAT configure GRE_MODE=PRODUCCION y credenciales API SOL.'),{status:409,code:'GRE_NO_PRODUCCION'});
  const token=await obtenerTokenGRE();
  const xmlFirmado=firmarXMLGRE(xml);
  const nombreBase=`${c.ruc}-09-${guia.serie}-${Number(guia.correlativo)}`;
  const zip=empaquetarGRE(nombreBase,xmlFirmado);
  const hash=crypto.createHash('sha256').update(zip).digest('hex');
  const payload={archivo:{nomArchivo:`${nombreBase}.zip`,arcGreZip:zip.toString('base64'),hashZip:hash}};
  const endpoint=`${c.api_base}/comprobantes/${encodeURIComponent(nombreBase)}`;
  const r=await fetch(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token.access_token}`,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok || !data.numTicket) throw Object.assign(new Error(data.msg||data.errors?.map(e=>e.desError||e.msg).join('; ')||`SUNAT GRE respondió HTTP ${r.status}`),{status:r.status===422?422:502,code:data.cod||'GRE_ENVIO_ERROR',sunat:data});
  return {ticket:data.numTicket,fechaRecepcion:data.fecRecepcion||null,nombreArchivo:`${nombreBase}.zip`,hashZip:hash,xmlFirmado};
}

async function consultarTicketGRE(ticket) {
    bloquearEmision();
  const c=obtenerConfiguracionGRE();
  if(c.modo!=='PRODUCCION') throw Object.assign(new Error('La consulta de ticket GRE requiere GRE_MODE=PRODUCCION.'),{status:409,code:'GRE_NO_PRODUCCION'});
  const token=await obtenerTokenGRE();
  const endpoint=`${c.api_base}/comprobantes/envios/${encodeURIComponent(ticket)}`;
  const r=await fetch(endpoint,{headers:{Authorization:`Bearer ${token.access_token}`,'Accept':'application/json'},signal:AbortSignal.timeout(60000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok) throw Object.assign(new Error(data.msg||`Consulta GRE HTTP ${r.status}`),{status:r.status===422?422:502,code:data.cod||'GRE_TICKET_ERROR',sunat:data});
  const cod=String(data.codRespuesta??'');
  if(cod==='98') return {estado:'PROCESANDO',codRespuesta:cod,data};
  if(cod==='0' && String(data.indCdrGenerado)==='1') { const cdr=parsearCDR(data.arcCdr); return {estado:cdr?.codigo==='0'?'ACEPTADO':'ACEPTADO_OBSERVACION',codRespuesta:cod,cdr,cdrBase64:data.arcCdr||null,data}; }
  if(cod==='99') { const cdr=String(data.indCdrGenerado)==='1'?parsearCDR(data.arcCdr):null; return {estado:'RECHAZADO',codRespuesta:cod,cdr,cdrBase64:data.arcCdr||null,error:data.error||null,data}; }
  return {estado:'PROCESANDO',codRespuesta:cod||'SIN_CODIGO',data};
}

module.exports={obtenerConfiguracionGRE,validarConfiguracionGRE,construirXMLGRE,firmarXMLGRE,enviarGRE,consultarTicketGRE};
