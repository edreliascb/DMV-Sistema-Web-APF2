const { bloquearEmision } = require('./entrega-fiscal.service');
const { fiscal: perfilFiscal, solActual } = require('./empresa-perfil.service');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const forge = require('node-forge');
const AdmZip = require('adm-zip');
const { SignedXml } = require('xml-crypto');


function escaparXML(valor) {
    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;');
}

function decodificarEntidadesXML(valor) {
    return String(valor ?? '')
        .replaceAll('&lt;', '<')
        .replaceAll('&gt;', '>')
        .replaceAll('&quot;', '"')
        .replaceAll('&apos;', "'")
        .replaceAll('&amp;', '&');
}

function numero(valor) {
    const n = Number(valor || 0);
    return Number.isFinite(n) ? n : 0;
}

function decimal(valor) {
    return numero(valor).toFixed(2);
}

function fechaISO(valor = new Date()) {
    const d = new Date(valor);
    if (Number.isNaN(d.getTime())) {
        return new Date().toISOString().slice(0, 10);
    }
    return d.toISOString().slice(0, 10);
}

function resolverRutaArchivo(valor) {
    const ruta = String(valor || '').trim();
    if (!ruta) return '';
    return path.isAbsolute(ruta)
        ? ruta
        : path.resolve(process.cwd(), ruta);
}

function obtenerConfiguracionSUNAT() {
    // Entrega empresarial: ninguna conexión habilitada durante la incorporación.
    const modo = 'PRODUCCION_PENDIENTE';
    const endpoint = null;

    return {
        modo,
        ruc: perfilFiscal().ruc,
        razon_social: perfilFiscal().razon_social,
        nombre_comercial: perfilFiscal().nombre_comercial,
        direccion: perfilFiscal().direccion,
        ubigeo: perfilFiscal().ubigeo,
        departamento: perfilFiscal().departamento,
        provincia: perfilFiscal().provincia,
        distrito: perfilFiscal().distrito,
        serie_boleta: perfilFiscal().serie_boleta.toUpperCase(),
        serie_factura: perfilFiscal().serie_factura.toUpperCase(),
        sol_usuario: "",
        sol_clave_configurada: false,
        certificado_configurado: false,
        certificado_ruta: null,
        endpoint,
        endpoint_wsdl: null,
        integracion_real: false,
        emision_habilitada: false
    };
}

function cargarCertificadoP12() {
    const config = obtenerConfiguracionSUNAT();
    const certPath = resolverRutaArchivo(process.env.SUNAT_CERT_P12 || '');
    const password = String(process.env.SUNAT_CERT_PASSWORD || '');

    if (!certPath || !fs.existsSync(certPath)) {
        const error = new Error('No se encontró el certificado digital SUNAT (.p12/.pfx).');
        error.code = 'SUNAT_CERT_NO_ENCONTRADO';
        error.status = 409;
        throw error;
    }

    try {
        const p12Buffer = fs.readFileSync(certPath);
        const p12Asn1 = forge.asn1.fromDer(
            forge.util.createBuffer(p12Buffer.toString('binary'))
        );
        const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

        const keyBags = p12.getBags({
            bagType: forge.pki.oids.pkcs8ShroudedKeyBag
        });
        let keyBag = (keyBags[forge.pki.oids.pkcs8ShroudedKeyBag] || [])[0];

        if (!keyBag) {
            const plainKeyBags = p12.getBags({
                bagType: forge.pki.oids.keyBag
            });
            keyBag = (plainKeyBags[forge.pki.oids.keyBag] || [])[0];
        }

        const certBags = p12.getBags({
            bagType: forge.pki.oids.certBag
        });
        const certBag = (certBags[forge.pki.oids.certBag] || [])[0];

        if (!keyBag?.key || !certBag?.cert) {
            throw new Error('El archivo PKCS#12 no contiene clave privada y certificado utilizables.');
        }

        const privateKeyPem = forge.pki.privateKeyToPem(keyBag.key);
        const certPem = forge.pki.certificateToPem(certBag.cert);
        const certBase64 = certPem
            .replace(/-----BEGIN CERTIFICATE-----/g, '')
            .replace(/-----END CERTIFICATE-----/g, '')
            .replace(/\r?\n/g, '')
            .trim();

        return {
            privateKeyPem,
            certPem,
            certBase64,
            cert: certBag.cert,
            certPath,
            config
        };
    } catch (error) {
        const wrapped = new Error(
            `No se pudo abrir el certificado digital: ${error.message}`
        );
        wrapped.code = 'SUNAT_CERT_INVALIDO';
        wrapped.status = 409;
        throw wrapped;
    }
}

function validarConfiguracionSUNAT() {
    const config = obtenerConfiguracionSUNAT();
    const faltantes = [];

    if (!/^\d{11}$/.test(config.ruc)) faltantes.push('SUNAT_RUC');
    if (!config.razon_social) faltantes.push('SUNAT_RAZON_SOCIAL');
    if (!config.direccion) faltantes.push('SUNAT_DIRECCION');
    if (!/^\d{6}$/.test(config.ubigeo)) faltantes.push('SUNAT_UBIGEO');
    if (!config.sol_usuario) faltantes.push('SUNAT_SOL_USUARIO');
    if (!config.sol_clave_configurada) faltantes.push('SUNAT_SOL_CLAVE');
    if (!String(process.env.SUNAT_CERT_P12 || '').trim()) faltantes.push('SUNAT_CERT_P12');
    if (!String(process.env.SUNAT_CERT_PASSWORD || '').trim()) faltantes.push('SUNAT_CERT_PASSWORD');

    if (faltantes.length) {
        return {
            ok: false,
            config,
            faltantes,
            certificado: null
        };
    }

    const certificado = cargarCertificadoP12();
    const ahora = new Date();
    const desde = certificado.cert.validity.notBefore;
    const hasta = certificado.cert.validity.notAfter;

    return {
        ok: ahora >= desde && ahora <= hasta,
        config,
        faltantes: [],
        certificado: {
            valido_desde: desde.toISOString(),
            valido_hasta: hasta.toISOString(),
            vigente: ahora >= desde && ahora <= hasta,
            subject: certificado.cert.subject.attributes
                .map(a => `${a.shortName || a.name}=${a.value}`)
                .join(', '),
            issuer: certificado.cert.issuer.attributes
                .map(a => `${a.shortName || a.name}=${a.value}`)
                .join(', ')
        }
    };
}

function tipoDocumentoCliente(venta) {
    const tipo = String(venta.tipo_documento || '').trim().toUpperCase();
    if (tipo === 'RUC') return '6';
    if (tipo === 'CE' || tipo === 'CARNET DE EXTRANJERIA' || tipo === 'CARNÉ DE EXTRANJERÍA') return '4';
    if (tipo === 'PASAPORTE') return '7';
    return '1';
}

function construirXMLUBL({ comprobante, venta, detalles, emisor }) {
    const tipoDocumento = comprobante.tipo_comprobante === 'FACTURA' ? '01' : '03';
    const clienteTipo = tipoDocumentoCliente(venta);
    const correlativo = String(Number(comprobante.correlativo));
    const numeroCompleto = `${comprobante.serie}-${correlativo}`;

    const lineas = detalles.map((item, index) => {
        const cantidad = numero(item.cantidad);
        const valorUnitario = numero(item.precio_unitario);
        const valorVenta = numero(item.subtotal);
        const igvLinea = Number((valorVenta * 0.18).toFixed(2));
        const precioVentaUnitario = cantidad > 0
            ? Number(((valorVenta + igvLinea) / cantidad).toFixed(6))
            : 0;
        const unidadMedida = String(
            item.unidad_medida ||
            (String(item.tipo_item || '').toUpperCase() === 'SERVICIO' ? 'ZZ' : 'NIU')
        ).trim().toUpperCase();

        return `
    <cac:InvoiceLine>
        <cbc:ID>${index + 1}</cbc:ID>
        <cbc:InvoicedQuantity unitCode="${escaparXML(unidadMedida)}" unitCodeListID="UN/ECE rec 20" unitCodeListAgencyName="United Nations Economic Commission for Europe">${cantidad}</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="PEN">${decimal(valorVenta)}</cbc:LineExtensionAmount>
        <cac:PricingReference>
            <cac:AlternativeConditionPrice>
                <cbc:PriceAmount currencyID="PEN">${precioVentaUnitario.toFixed(6)}</cbc:PriceAmount>
                <cbc:PriceTypeCode>01</cbc:PriceTypeCode>
            </cac:AlternativeConditionPrice>
        </cac:PricingReference>
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="PEN">${decimal(igvLinea)}</cbc:TaxAmount>
            <cac:TaxSubtotal>
                <cbc:TaxableAmount currencyID="PEN">${decimal(valorVenta)}</cbc:TaxableAmount>
                <cbc:TaxAmount currencyID="PEN">${decimal(igvLinea)}</cbc:TaxAmount>
                <cac:TaxCategory>
                    <cbc:Percent>18.00</cbc:Percent>
                    <cbc:TaxExemptionReasonCode>10</cbc:TaxExemptionReasonCode>
                    <cac:TaxScheme>
                        <cbc:ID>1000</cbc:ID>
                        <cbc:Name>IGV</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                </cac:TaxCategory>
            </cac:TaxSubtotal>
        </cac:TaxTotal>
        <cac:Item>
            <cbc:Description>${escaparXML(item.producto)}</cbc:Description>
            <cac:SellersItemIdentification>
                <cbc:ID>${escaparXML(item.codigo || item.id_producto)}</cbc:ID>
            </cac:SellersItemIdentification>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="PEN">${valorUnitario.toFixed(6)}</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>`;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice
    xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
    xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
    xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
    xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
    xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">
    <ext:UBLExtensions>
        <ext:UBLExtension>
            <ext:ExtensionContent></ext:ExtensionContent>
        </ext:UBLExtension>
    </ext:UBLExtensions>
    <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
    <cbc:CustomizationID>2.0</cbc:CustomizationID>
    <cbc:ID>${numeroCompleto}</cbc:ID>
    <cbc:IssueDate>${fechaISO(comprobante.fecha_emision)}</cbc:IssueDate>
    <cbc:InvoiceTypeCode listID="0101">${tipoDocumento}</cbc:InvoiceTypeCode>
    <cbc:DocumentCurrencyCode>PEN</cbc:DocumentCurrencyCode>

    <cac:Signature>
        <cbc:ID>IDSignDMV</cbc:ID>
        <cac:SignatoryParty>
            <cac:PartyIdentification>
                <cbc:ID>${escaparXML(emisor.ruc)}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyName>
                <cbc:Name>${escaparXML(emisor.razon_social)}</cbc:Name>
            </cac:PartyName>
        </cac:SignatoryParty>
        <cac:DigitalSignatureAttachment>
            <cac:ExternalReference>
                <cbc:URI>#SignatureDMV</cbc:URI>
            </cac:ExternalReference>
        </cac:DigitalSignatureAttachment>
    </cac:Signature>

    <cac:AccountingSupplierParty>
        <cac:Party>
            <cac:PartyIdentification>
                <cbc:ID schemeID="6">${escaparXML(emisor.ruc)}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyName>
                <cbc:Name>${escaparXML(emisor.nombre_comercial || emisor.razon_social)}</cbc:Name>
            </cac:PartyName>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${escaparXML(emisor.razon_social)}</cbc:RegistrationName>
                <cac:RegistrationAddress>
                    <cbc:ID>${escaparXML(emisor.ubigeo)}</cbc:ID>
                    <cbc:AddressTypeCode>0000</cbc:AddressTypeCode>
                    ${emisor.provincia ? `<cbc:CityName>${escaparXML(emisor.provincia)}</cbc:CityName>` : ""}
                    ${emisor.departamento ? `<cbc:CountrySubentity>${escaparXML(emisor.departamento)}</cbc:CountrySubentity>` : ""}
                    ${emisor.distrito ? `<cbc:District>${escaparXML(emisor.distrito)}</cbc:District>` : ""}
                    <cac:AddressLine>
                        <cbc:Line>${escaparXML(emisor.direccion)}</cbc:Line>
                    </cac:AddressLine>
                    <cac:Country>
                        <cbc:IdentificationCode>PE</cbc:IdentificationCode>
                    </cac:Country>
                </cac:RegistrationAddress>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingSupplierParty>

    <cac:AccountingCustomerParty>
        <cac:Party>
            <cac:PartyIdentification>
                <cbc:ID schemeID="${clienteTipo}">${escaparXML(venta.numero_documento || '')}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${escaparXML(venta.cliente)}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingCustomerParty>

    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="PEN">${decimal(venta.igv)}</cbc:TaxAmount>
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="PEN">${decimal(venta.subtotal)}</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="PEN">${decimal(venta.igv)}</cbc:TaxAmount>
            <cac:TaxCategory>
                <cbc:Percent>18.00</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>1000</cbc:ID>
                    <cbc:Name>IGV</cbc:Name>
                    <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                </cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>
    </cac:TaxTotal>

    <cac:LegalMonetaryTotal>
        <cbc:LineExtensionAmount currencyID="PEN">${decimal(venta.subtotal)}</cbc:LineExtensionAmount>
        <cbc:TaxInclusiveAmount currencyID="PEN">${decimal(venta.total)}</cbc:TaxInclusiveAmount>
        <cbc:PayableAmount currencyID="PEN">${decimal(venta.total)}</cbc:PayableAmount>
    </cac:LegalMonetaryTotal>
${lineas}
</Invoice>`;
}

function firmarXML(xml) {
    bloquearEmision();
    const material = cargarCertificadoP12();

    const sig = new SignedXml({
        privateKey: material.privateKeyPem,
        publicCert: material.certPem,
        canonicalizationAlgorithm: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
        signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256'
    });

    sig.addReference({
        xpath: "/*[local-name(.)='Invoice']",
        transforms: [
            'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
            'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'
        ],
        digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
        isEmptyUri: true
    });

    sig.computeSignature(xml, {
        prefix: 'ds',
        location: {
            reference: "//*[local-name(.)='ExtensionContent'][1]",
            action: 'append'
        }
    });

    let firmado = sig.getSignedXml();
    firmado = firmado.replace(
        /<ds:Signature(\s|>)/,
        '<ds:Signature Id="SignatureDMV"$1'
    );

    return firmado;
}

function hashDocumento(xml) {
    return crypto.createHash('sha256').update(xml, 'utf8').digest('hex');
}

function crearZipComprobante(nombreBase, xmlFirmado) {
    const zip = new AdmZip();
    zip.addFile(`${nombreBase}.xml`, Buffer.from(xmlFirmado, 'utf8'));
    return zip.toBuffer();
}

function extraerTag(xml, tag) {
    const re = new RegExp(`<(?:[^:>]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[^:>]+:)?${tag}>`, 'i');
    const m = String(xml || '').match(re);
    return m ? decodificarEntidadesXML(m[1].trim()) : '';
}

function extraerTags(xml, tag) {
    const re = new RegExp(`<(?:[^:>]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[^:>]+:)?${tag}>`, 'gi');
    return [...String(xml || '').matchAll(re)]
        .map(m => decodificarEntidadesXML(m[1].trim()))
        .filter(Boolean);
}

function parsearSoapFault(xml) {
    const faultCode = extraerTag(xml, 'faultcode');
    const faultString = extraerTag(xml, 'faultstring');
    if (!faultCode && !faultString) return null;

    const codeMatch = `${faultCode} ${faultString}`.match(/\b(\d{4})\b/);
    return {
        codigo: codeMatch ? codeMatch[1] : (faultCode || 'SOAP_FAULT'),
        mensaje: faultString || 'SUNAT devolvió un SOAP Fault.'
    };
}

function parsearCDR(cdrZipBuffer) {
    const zip = new AdmZip(cdrZipBuffer);
    const entry = zip.getEntries().find(e => !e.isDirectory && e.entryName.toLowerCase().endsWith('.xml'));
    if (!entry) {
        const error = new Error('El CDR devuelto por SUNAT no contiene un XML.');
        error.code = 'SUNAT_CDR_INVALIDO';
        throw error;
    }

    const cdrXml = entry.getData().toString('utf8');
    const codigo = extraerTag(cdrXml, 'ResponseCode') || 'SIN_CODIGO';
    const descripcion = extraerTag(cdrXml, 'Description') || 'SUNAT procesó el comprobante.';
    const notas = extraerTags(cdrXml, 'Note');

    return {
        cdrXml,
        codigo,
        descripcion,
        notas,
        estado: codigo === '0' ? 'ACEPTADO' : 'RECHAZADO'
    };
}

async function enviarSoapSUNAT({ endpoint, username, password, fileName, zipBuffer }) {
    const envelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope
 xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
 xmlns:ser="http://service.sunat.gob.pe"
 xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
 <soapenv:Header>
  <wsse:Security>
   <wsse:UsernameToken>
    <wsse:Username>${escaparXML(username)}</wsse:Username>
    <wsse:Password>${escaparXML(password)}</wsse:Password>
   </wsse:UsernameToken>
  </wsse:Security>
 </soapenv:Header>
 <soapenv:Body>
  <ser:sendBill>
   <fileName>${escaparXML(fileName)}</fileName>
   <contentFile>${zipBuffer.toString('base64')}</contentFile>
  </ser:sendBill>
 </soapenv:Body>
</soapenv:Envelope>`;

    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml; charset=utf-8',
                'SOAPAction': 'urn:sendBill',
                'User-Agent': 'DMV-Sistema-Web-APF3/1.0'
            },
            body: envelope,
            signal: AbortSignal.timeout(60000)
        });
    } catch (error) {
        const wrapped = new Error(`No se pudo conectar con SUNAT: ${error.message}`);
        wrapped.code = 'SUNAT_CONEXION';
        wrapped.status = 502;
        throw wrapped;
    }

    const body = await response.text();
    const fault = parsearSoapFault(body);
    if (fault) {
        const error = new Error(`SUNAT rechazó el envío: ${fault.mensaje}`);
        error.code = fault.codigo;
        error.status = 422;
        throw error;
    }

    if (!response.ok) {
        const error = new Error(`SUNAT respondió HTTP ${response.status}.`);
        error.code = `SUNAT_HTTP_${response.status}`;
        error.status = 502;
        throw error;
    }

    const applicationResponse = extraerTag(body, 'applicationResponse');
    if (!applicationResponse) {
        const error = new Error('SUNAT no devolvió applicationResponse/CDR.');
        error.code = 'SUNAT_SIN_CDR';
        error.status = 502;
        throw error;
    }

    return Buffer.from(applicationResponse.replace(/\s+/g, ''), 'base64');
}

async function enviarComprobanteSUNAT({ comprobante, xml }) {
    bloquearEmision();
    const config = obtenerConfiguracionSUNAT();
    const validacion = validarConfiguracionSUNAT();

    if (!validacion.ok) {
        const detalles = validacion.faltantes?.length
            ? `Faltan: ${validacion.faltantes.join(', ')}`
            : 'El certificado digital está vencido o aún no es vigente.';
        const error = new Error(`Configuración SUNAT inválida. ${detalles}`);
        error.code = 'SUNAT_CONFIG_INCOMPLETA';
        error.status = 409;
        throw error;
    }

    const xmlFirmado = firmarXML(xml);
    const tipoCodigo = comprobante.tipo_comprobante === 'FACTURA' ? '01' : '03';
    const correlativo = String(Number(comprobante.correlativo));
    const nombreBase = `${config.ruc}-${tipoCodigo}-${comprobante.serie}-${correlativo}`;
    const fileName = `${nombreBase}.zip`;
    const zipBuffer = crearZipComprobante(nombreBase, xmlFirmado);

    const username = `${config.ruc}${config.sol_usuario}`;
    const password = solActual().clave;

    const cdrZip = await enviarSoapSUNAT({
        endpoint: config.endpoint,
        username,
        password,
        fileName,
        zipBuffer
    });

    const cdr = parsearCDR(cdrZip);
    const mensaje = cdr.notas.length
        ? `${cdr.descripcion} | Observaciones: ${cdr.notas.join(' | ')}`
        : cdr.descripcion;

    return {
        success: cdr.estado === 'ACEPTADO',
        modo: config.modo,
        estado: cdr.estado,
        codigo: cdr.codigo,
        mensaje,
        ticket: null,
        hash: hashDocumento(xmlFirmado),
        xmlFirmado,
        cdrXml: cdr.cdrXml,
        cdrZipBase64: cdrZip.toString('base64'),
        observaciones: cdr.notas,
        nombreArchivo: fileName
    };
}

function pdfEscape(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7E]/g, '?')
        .replaceAll('\\', '\\\\')
        .replaceAll('(', '\\(')
        .replaceAll(')', '\\)');
}

function construirPDFBasico({ comprobante, venta, detalles, emisor }) {
    const numeroCompleto = `${comprobante.serie}-${String(comprobante.correlativo).padStart(8, '0')}`;
    const lineas = [
        emisor.razon_social,
        `RUC: ${emisor.ruc}`,
        emisor.direccion,
        '',
        `${comprobante.tipo_comprobante} ELECTRONICA`,
        numeroCompleto,
        `Fecha: ${fechaISO(comprobante.fecha_emision)}`,
        '',
        `Cliente: ${venta.cliente}`,
        `${venta.tipo_documento || 'DOC'}: ${venta.numero_documento || '-'}`,
        `Direccion: ${venta.direccion || '-'}`,
        '',
        'DETALLE'
    ];

    detalles.forEach(item => {
        lineas.push(`${item.cantidad} x ${item.producto}  S/ ${decimal(item.subtotal)}`);
    });

    lineas.push(
        '',
        `Subtotal: S/ ${decimal(venta.subtotal)}`,
        `IGV 18%: S/ ${decimal(venta.igv)}`,
        `TOTAL: S/ ${decimal(venta.total)}`,
        `Metodo de pago: ${venta.metodo_pago || '-'}`,
        '',
        `Estado SUNAT: ${comprobante.estado_sunat}`,
        comprobante.codigo_respuesta ? `Codigo: ${comprobante.codigo_respuesta}` : '',
        comprobante.mensaje_respuesta || '',
        '',
        `Hash: ${comprobante.hash_documento || '-'}`,
        '',
        'Representacion impresa generada por DMV - APF3.'
    );

    const comandos = [];
    let y = 800;
    comandos.push('BT');
    comandos.push('/F1 11 Tf');

    lineas.forEach(linea => {
        if (y < 60) return;
        comandos.push(`1 0 0 1 48 ${y} Tm (${pdfEscape(linea)}) Tj`);
        y -= 16;
    });
    comandos.push('ET');

    const stream = comandos.join('\n');
    const objetos = [];
    objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objetos[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
    objetos[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objetos[5] = `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 1; i <= 5; i++) {
        offsets[i] = Buffer.byteLength(pdf, 'ascii');
        pdf += `${i} 0 obj\n${objetos[i]}\nendobj\n`;
    }

    const xref = Buffer.byteLength(pdf, 'ascii');
    pdf += 'xref\n0 6\n';
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= 5; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(pdf, 'ascii');
}



/* =========================================================
   SUNAT - RESUMEN DIARIO DE BOLETAS (UBL 2.0)
   SEE - Sistemas del Contribuyente
   ========================================================= */

function fechaCompacta(valor = new Date()) {
    return fechaISO(valor).replaceAll('-', '');
}

function dormir(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function esErrorTransitorio(error) {
    const codigo = String(error?.code || '');
    const status = Number(error?.status || 0);
    return codigo === 'SUNAT_CONEXION'
        || codigo.startsWith('SUNAT_HTTP_5')
        || status === 502
        || status === 503
        || status === 504;
}

async function conReintentos(fn, opciones = {}) {
    const maxIntentos = Math.max(1, Number(opciones.maxIntentos || process.env.SUNAT_RETRY_MAX || 3));
    const esperaBaseMs = Math.max(250, Number(opciones.esperaBaseMs || process.env.SUNAT_RETRY_BASE_MS || 1000));
    let ultimoError;

    for (let intento = 1; intento <= maxIntentos; intento += 1) {
        try {
            return await fn(intento);
        } catch (error) {
            ultimoError = error;
            if (!esErrorTransitorio(error) || intento >= maxIntentos) {
                throw error;
            }
            await dormir(esperaBaseMs * Math.pow(2, intento - 1));
        }
    }

    throw ultimoError;
}

function firmarXMLResumenDiario(xml, signatureId) {
    bloquearEmision();
    const material = cargarCertificadoP12();
    const sig = new SignedXml({
        privateKey: material.privateKeyPem,
        publicCert: material.certPem,
        canonicalizationAlgorithm: 'http://www.w3.org/TR/2001/REC-xml-c14n-20010315',
        signatureAlgorithm: 'http://www.w3.org/2001/04/xmldsig-more#rsa-sha256'
    });

    sig.addReference({
        xpath: "/*[local-name(.)='SummaryDocuments']",
        transforms: [
            'http://www.w3.org/2000/09/xmldsig#enveloped-signature',
            'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'
        ],
        digestAlgorithm: 'http://www.w3.org/2001/04/xmlenc#sha256',
        isEmptyUri: true
    });

    sig.computeSignature(xml, {
        prefix: 'ds',
        location: {
            reference: "//*[local-name(.)='ExtensionContent'][1]",
            action: 'append'
        }
    });

    let firmado = sig.getSignedXml();
    firmado = firmado.replace(
        /<ds:Signature(\s|>)/,
        `<ds:Signature Id="${escaparXML(signatureId)}"$1`
    );
    return firmado;
}

function construirXMLResumenDiario({ resumen, comprobantes, emisor }) {
    const fechaDocumentos = fechaISO(resumen.fecha_documentos);
    const fechaGeneracion = fechaISO(resumen.fecha_generacion || new Date());
    const secuencia = Number(resumen.secuencia || 1);
    const idResumen = `RC-${fechaCompacta(fechaDocumentos)}-${secuencia}`;
    const signatureId = `SIG-${idResumen}`;

    const lineas = comprobantes.map((c, index) => {
        const docNumero = String(c.numero_documento || '').trim();
        const docTipo = tipoDocumentoCliente(c);
        const cliente = docNumero
            ? `\n        <cac:AccountingCustomerParty>\n            <cbc:CustomerAssignedAccountID>${escaparXML(docNumero)}</cbc:CustomerAssignedAccountID>\n            <cbc:AdditionalAccountID>${escaparXML(docTipo)}</cbc:AdditionalAccountID>\n        </cac:AccountingCustomerParty>`
            : '';

        return `
    <sac:SummaryDocumentsLine>
        <cbc:LineID>${index + 1}</cbc:LineID>
        <cbc:DocumentTypeCode>03</cbc:DocumentTypeCode>
        <cbc:ID>${escaparXML(c.serie)}-${Number(c.correlativo)}</cbc:ID>${cliente}
        <cac:Status>
            <cbc:ConditionCode>1</cbc:ConditionCode>
        </cac:Status>
        <sac:TotalAmount currencyID="PEN">${decimal(c.total)}</sac:TotalAmount>
        <sac:BillingPayment>
            <cbc:PaidAmount currencyID="PEN">${decimal(c.subtotal)}</cbc:PaidAmount>
            <cbc:InstructionID>01</cbc:InstructionID>
        </sac:BillingPayment>
        <sac:BillingPayment>
            <cbc:PaidAmount currencyID="PEN">0.00</cbc:PaidAmount>
            <cbc:InstructionID>02</cbc:InstructionID>
        </sac:BillingPayment>
        <sac:BillingPayment>
            <cbc:PaidAmount currencyID="PEN">0.00</cbc:PaidAmount>
            <cbc:InstructionID>03</cbc:InstructionID>
        </sac:BillingPayment>
        <cac:TaxTotal>
            <cbc:TaxAmount currencyID="PEN">${decimal(c.igv)}</cbc:TaxAmount>
            <cac:TaxSubtotal>
                <cbc:TaxAmount currencyID="PEN">${decimal(c.igv)}</cbc:TaxAmount>
                <cac:TaxCategory>
                    <cac:TaxScheme>
                        <cbc:ID>1000</cbc:ID>
                        <cbc:Name>IGV</cbc:Name>
                        <cbc:TaxTypeCode>VAT</cbc:TaxTypeCode>
                    </cac:TaxScheme>
                </cac:TaxCategory>
            </cac:TaxSubtotal>
        </cac:TaxTotal>
    </sac:SummaryDocumentsLine>`;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<p:SummaryDocuments
    xmlns:p="urn:sunat:names:specification:ubl:peru:schema:xsd:SummaryDocuments-1"
    xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
    xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
    xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
    xmlns:sac="urn:sunat:names:specification:ubl:peru:schema:xsd:SunatAggregateComponents-1"
    xmlns:ds="http://www.w3.org/2000/09/xmldsig#">
    <ext:UBLExtensions>
        <ext:UBLExtension>
            <ext:ExtensionContent></ext:ExtensionContent>
        </ext:UBLExtension>
    </ext:UBLExtensions>
    <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
    <cbc:CustomizationID>1.1</cbc:CustomizationID>
    <cbc:ID>${idResumen}</cbc:ID>
    <cbc:ReferenceDate>${fechaDocumentos}</cbc:ReferenceDate>
    <cbc:IssueDate>${fechaGeneracion}</cbc:IssueDate>
    <cbc:Note>CONSOLIDADO DE BOLETAS DE VENTA</cbc:Note>
    <cac:Signature>
        <cbc:ID>${signatureId}</cbc:ID>
        <cac:SignatoryParty>
            <cac:PartyIdentification>
                <cbc:ID>${escaparXML(emisor.ruc)}</cbc:ID>
            </cac:PartyIdentification>
            <cac:PartyName>
                <cbc:Name>${escaparXML(emisor.razon_social)}</cbc:Name>
            </cac:PartyName>
        </cac:SignatoryParty>
        <cac:DigitalSignatureAttachment>
            <cac:ExternalReference>
                <cbc:URI>#${signatureId}</cbc:URI>
            </cac:ExternalReference>
        </cac:DigitalSignatureAttachment>
    </cac:Signature>
    <cac:AccountingSupplierParty>
        <cbc:CustomerAssignedAccountID>${escaparXML(emisor.ruc)}</cbc:CustomerAssignedAccountID>
        <cbc:AdditionalAccountID>6</cbc:AdditionalAccountID>
        <cac:Party>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${escaparXML(emisor.razon_social)}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingSupplierParty>${lineas}
</p:SummaryDocuments>`;
}

function credencialesSUNAT() {
    const config = obtenerConfiguracionSUNAT();
    return {
        config,
        username: `${config.ruc}${config.sol_usuario}`,
        password: solActual().clave
    };
}

async function ejecutarSoap({ endpoint, soapAction, envelope }) {
    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'text/xml; charset=utf-8',
                'SOAPAction': soapAction,
                'User-Agent': 'DMV-Sistema-Web-APF3/1.0'
            },
            body: envelope,
            signal: AbortSignal.timeout(60000)
        });
    } catch (error) {
        const wrapped = new Error(`No se pudo conectar con SUNAT: ${error.message}`);
        wrapped.code = 'SUNAT_CONEXION';
        wrapped.status = 502;
        throw wrapped;
    }

    const body = await response.text();
    const fault = parsearSoapFault(body);
    if (fault) {
        const error = new Error(`SUNAT rechazó la solicitud: ${fault.mensaje}`);
        error.code = fault.codigo;
        error.status = 422;
        throw error;
    }

    if (!response.ok) {
        const error = new Error(`SUNAT respondió HTTP ${response.status}.`);
        error.code = `SUNAT_HTTP_${response.status}`;
        error.status = response.status >= 500 ? 502 : 422;
        throw error;
    }

    return body;
}

async function enviarResumenSUNAT({ resumen, xml }) {
    bloquearEmision();
    const validacion = validarConfiguracionSUNAT();
    if (!validacion.ok) {
        const detalles = validacion.faltantes?.length
            ? `Faltan: ${validacion.faltantes.join(', ')}`
            : 'El certificado digital no se encuentra vigente.';
        const error = new Error(`Configuración SUNAT inválida. ${detalles}`);
        error.code = 'SUNAT_CONFIG_INCOMPLETA';
        error.status = 409;
        throw error;
    }

    const { config, username, password } = credencialesSUNAT();
    const idResumen = `RC-${fechaCompacta(resumen.fecha_documentos)}-${Number(resumen.secuencia)}`;
    const nombreBase = `${config.ruc}-${idResumen}`;
    const fileName = `${nombreBase}.zip`;
    const xmlFirmado = firmarXMLResumenDiario(xml, `SIG-${idResumen}`);
    const zipBuffer = crearZipComprobante(nombreBase, xmlFirmado);

    const envelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
 <soapenv:Header><wsse:Security><wsse:UsernameToken><wsse:Username>${escaparXML(username)}</wsse:Username><wsse:Password>${escaparXML(password)}</wsse:Password></wsse:UsernameToken></wsse:Security></soapenv:Header>
 <soapenv:Body><ser:sendSummary><fileName>${escaparXML(fileName)}</fileName><contentFile>${zipBuffer.toString('base64')}</contentFile></ser:sendSummary></soapenv:Body>
</soapenv:Envelope>`;

    const body = await conReintentos(() => ejecutarSoap({
        endpoint: config.endpoint,
        soapAction: 'urn:sendSummary',
        envelope
    }));

    const ticket = extraerTag(body, 'ticket');
    if (!ticket) {
        const error = new Error('SUNAT no devolvió el ticket del Resumen Diario.');
        error.code = 'SUNAT_SIN_TICKET';
        error.status = 502;
        throw error;
    }

    return {
        modo: config.modo,
        ticket,
        xmlFirmado,
        hash: hashDocumento(xmlFirmado),
        nombreArchivo: fileName
    };
}

async function consultarTicketSUNAT(ticket) {
    bloquearEmision();
    const validacion = validarConfiguracionSUNAT();
    if (!validacion.ok) {
        const error = new Error('La configuración SUNAT está incompleta para consultar el ticket.');
        error.code = 'SUNAT_CONFIG_INCOMPLETA';
        error.status = 409;
        throw error;
    }

    const { config, username, password } = credencialesSUNAT();
    const envelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ser="http://service.sunat.gob.pe" xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
 <soapenv:Header><wsse:Security><wsse:UsernameToken><wsse:Username>${escaparXML(username)}</wsse:Username><wsse:Password>${escaparXML(password)}</wsse:Password></wsse:UsernameToken></wsse:Security></soapenv:Header>
 <soapenv:Body><ser:getStatus><ticket>${escaparXML(ticket)}</ticket></ser:getStatus></soapenv:Body>
</soapenv:Envelope>`;

    const body = await conReintentos(() => ejecutarSoap({
        endpoint: config.endpoint,
        soapAction: 'urn:getStatus',
        envelope
    }));

    const statusCode = extraerTag(body, 'statusCode');
    const content = extraerTag(body, 'content');
    if (!statusCode) {
        const error = new Error('SUNAT no devolvió statusCode para el ticket.');
        error.code = 'SUNAT_STATUS_INVALIDO';
        error.status = 502;
        throw error;
    }

    if (statusCode === '98') {
        return {
            statusCode,
            estado: 'PROCESANDO',
            mensaje: 'SUNAT continúa procesando el Resumen Diario.',
            cdr: null,
            cdrZipBase64: null
        };
    }

    let cdr = null;
    let zipBuffer = null;
    if (content) {
        zipBuffer = Buffer.from(content.replace(/\s+/g, ''), 'base64');
        try {
            cdr = parsearCDR(zipBuffer);
        } catch (error) {
            if (statusCode === '0') throw error;
        }
    }

    if (statusCode === '0') {
        const estado = cdr?.estado === 'ACEPTADO' ? 'ACEPTADO' : 'RECHAZADO';
        return {
            statusCode,
            estado,
            mensaje: cdr?.descripcion || 'SUNAT terminó el procesamiento del Resumen Diario.',
            cdr,
            cdrZipBase64: zipBuffer?.toString('base64') || null
        };
    }

    return {
        statusCode,
        estado: 'RECHAZADO',
        mensaje: cdr?.descripcion || 'SUNAT procesó el Resumen Diario con errores.',
        cdr,
        cdrZipBase64: zipBuffer?.toString('base64') || null
    };
}

module.exports = {
    obtenerConfiguracionSUNAT,
    validarConfiguracionSUNAT,
    construirXMLUBL,
    firmarXML,
    hashDocumento,
    enviarComprobanteSUNAT,
    construirPDFBasico,
    construirXMLResumenDiario,
    enviarResumenSUNAT,
    consultarTicketSUNAT,
    firmarXMLResumenDiario,
    conReintentos
};
