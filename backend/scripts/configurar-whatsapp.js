const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT = path.resolve(__dirname, '..', '..');
const ENV = path.join(ROOT, '.env');

function ask(question, defaultValue = '') {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    return new Promise(resolve => {
        rl.question(`${question}${defaultValue ? ` [${defaultValue}]` : ''}: `, answer => {
            rl.close();
            resolve((answer || defaultValue).trim());
        });
    });
}

function askSecret(question, existing = false) {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) return ask(question);
    return new Promise(resolve => {
        process.stdout.write(`${question}${existing ? ' [Enter = conservar actual]' : ''}: `);
        let value = '';
        const stdin = process.stdin;
        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding('utf8');
        const onData = ch => {
            if (ch === '\r' || ch === '\n') {
                stdin.setRawMode(false);
                stdin.pause();
                stdin.off('data', onData);
                process.stdout.write('\n');
                resolve(value.trim());
                return;
            }
            if (ch === '\u0003') process.exit(130);
            if (ch === '\u007f' || ch === '\b') {
                if (value.length) {
                    value = value.slice(0, -1);
                    process.stdout.write('\b \b');
                }
                return;
            }
            value += ch;
            process.stdout.write('*');
        };
        stdin.on('data', onData);
    });
}

function parseEnv(text) {
    const map = new Map();
    for (const line of text.split(/\r?\n/)) {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
        if (match) map.set(match[1], match[2]);
    }
    return map;
}

function upsertEnv(text, values) {
    const lines = text.split(/\r?\n/);
    const done = new Set();
    const result = lines.map(line => {
        const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
        if (match && Object.prototype.hasOwnProperty.call(values, match[1])) {
            done.add(match[1]);
            return `${match[1]}=${values[match[1]]}`;
        }
        return line;
    });
    const missing = Object.keys(values).filter(k => !done.has(k));
    if (missing.length) {
        result.push('', '# WhatsApp Business Cloud API - configuración local');
        for (const key of missing) result.push(`${key}=${values[key]}`);
    }
    return result.join('\n').replace(/\n{4,}/g, '\n\n\n').trimEnd() + '\n';
}

(async () => {
    if (!fs.existsSync(ENV)) {
        console.error('❌ No existe .env. Créalo primero a partir de .env.example.');
        process.exit(1);
    }

    const original = fs.readFileSync(ENV, 'utf8');
    const current = parseEnv(original);

    console.log('\n==============================================');
    console.log(' DMV - CONFIGURAR WHATSAPP CLOUD API');
    console.log('==============================================\n');
    console.log('Los secretos se guardan SOLO en tu archivo .env local.\n');

    const graph = await ask('Graph API', current.get('WHATSAPP_GRAPH_VERSION') || 'v26.0');
    const phone = await ask('Phone Number ID', current.get('WHATSAPP_PHONE_NUMBER_ID') || '');
    const waba = await ask('WABA ID', current.get('WHATSAPP_WABA_ID') || '');
    const accessInput = await askSecret('Access Token', Boolean(current.get('WHATSAPP_ACCESS_TOKEN')));
    const verifyInput = await askSecret('Verify Token (elige uno largo y privado)', Boolean(current.get('WHATSAPP_VERIFY_TOKEN')));
    const secretInput = await askSecret('Meta App Secret', Boolean(current.get('WHATSAPP_APP_SECRET')));

    const cot = await ask('Plantilla cotización', current.get('WHATSAPP_TEMPLATE_COTIZACION') || 'dmv_cotizacion');
    const ven = await ask('Plantilla venta', current.get('WHATSAPP_TEMPLATE_VENTA') || 'dmv_venta_confirmada');
    const ser = await ask('Plantilla servicio', current.get('WHATSAPP_TEMPLATE_SERVICIO') || 'dmv_servicio_estado');
    const comp = await ask('Plantilla comprobante', current.get('WHATSAPP_TEMPLATE_COMPROBANTE') || 'dmv_comprobante');

    const values = {
        WHATSAPP_GRAPH_VERSION: graph,
        WHATSAPP_PHONE_NUMBER_ID: phone,
        WHATSAPP_WABA_ID: waba,
        WHATSAPP_ACCESS_TOKEN: accessInput || current.get('WHATSAPP_ACCESS_TOKEN') || '',
        WHATSAPP_VERIFY_TOKEN: verifyInput || current.get('WHATSAPP_VERIFY_TOKEN') || '',
        WHATSAPP_APP_SECRET: secretInput || current.get('WHATSAPP_APP_SECRET') || '',
        WHATSAPP_REQUIRE_SIGNATURE: 'true',
        WHATSAPP_ALLOW_FREEFORM: current.get('WHATSAPP_ALLOW_FREEFORM') || 'false',
        WHATSAPP_TEMPLATE_LANGUAGE: current.get('WHATSAPP_TEMPLATE_LANGUAGE') || 'es_PE',
        WHATSAPP_TEMPLATE_COTIZACION: cot,
        WHATSAPP_TEMPLATE_VENTA: ven,
        WHATSAPP_TEMPLATE_SERVICIO: ser,
        WHATSAPP_TEMPLATE_COMPROBANTE: comp
    };

    fs.writeFileSync(ENV, upsertEnv(original, values), 'utf8');
    console.log('\n✅ Configuración WhatsApp guardada en .env local.');
    console.log('Ahora ejecuta: npm run whatsapp:verificar');
    console.log('No se imprimieron tus tokens ni secretos.\n');
})();
