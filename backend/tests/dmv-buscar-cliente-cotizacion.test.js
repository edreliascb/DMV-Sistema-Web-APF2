'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const fuente=fs.readFileSync(path.join(__dirname,'../../frontend/js/dmv-buscar-cliente-cotizacion.js'),'utf8');
const cliente={id_cliente:7,numero_documento:'12345678',nombres_razon_social:'CLIENTE DEMO',estado:true};
function iniciar(api, confirmar=()=>false){
    const elementos={};
    class Elemento {
        constructor(){this.children=[];this.options=this.children;this.listeners={};this.style={};this.value='';this.textContent='';}
        closest(s){assert.equal(s,'.form-group');return grupo;}
        set innerHTML(html){for(const m of html.matchAll(/\bid="([^"]+)"/g)) elementos[m[1]]=new Elemento();}
        insertAdjacentElement(_,el){elementos[el.id]=el;}
        add(el){this.children.push(el);}
        replaceChildren(){this.children.length=0;}
        addEventListener(k,f){this.listeners[k]=f;}
        dispatchEvent(e){this.listeners[e.type]?.(e);}
    }
    const grupo=new Elemento(),sel=new Elemento();
    elementos.clienteCotizacion=sel; elementos.btnNuevaCotizacion=new Elemento();
    const llamadas=[];
    vm.runInNewContext(fuente,{document:{getElementById:id=>elementos[id]||null,createElement:()=>new Elemento()},
        apiFetch:async (ruta,opts)=>{llamadas.push({ruta,opts});return api(ruta,opts);},
        window:{confirm:confirmar},Option:class{constructor(text,value){this.text=text;this.value=value;}},
        Event:class{constructor(type){this.type=type;}},MutationObserver:class{observe(){} } });
    return {sel,grupo,llamadas,campo:elementos.dmvBuscarClienteCotizacion,boton:elementos.dmvBtnBuscarClienteCotizacion,
        lista:elementos.dmvResultadosClienteCotizacion,mensaje:elementos.dmvMensajeClienteCotizacion,
        fd:elementos.dmvBtnConsultarDniFD, registrar:elementos.dmvBtnRegistrarYSeleccionar};
}
const rutas=ui=>ui.llamadas.map(c=>c.ruta);
async function buscar(ui,valor){ui.campo.value=valor;await ui.boton.listeners.click();}
test('DNI registrado: solo consulta local, selecciona cliente y no consume FD',async()=>{
    const ui=iniciar(async()=>({clientes:[cliente]})); await buscar(ui,'12345678');
    assert.deepEqual(rutas(ui),['/clientes?buscar=12345678']);assert.equal(ui.sel.value,'7');
    assert.match(ui.mensaje.textContent,/No se consultó Codart/);assert.equal(ui.fd.style.display,'none');
});
test('DNI inválido no accede a ninguna API',async()=>{
    const ui=iniciar(async()=>{throw Error('No debe llamar');});await buscar(ui,'123');
    assert.deepEqual(rutas(ui),[]);assert.match(ui.mensaje.textContent,/8 d.gitos/);
});
test('nombre ambiguo requiere seleccionar una coincidencia',async()=>{
    const ui=iniciar(async()=>({clientes:[{...cliente,nombres_razon_social:'JUAN PEREZ'},{...cliente,id_cliente:8,numero_documento:'12345679',nombres_razon_social:'JUAN ROJAS'}]}));
    await buscar(ui,'Juan');assert.equal(ui.sel.value,'');assert.equal(ui.lista.children.length,3);
    ui.lista.value='8';ui.lista.listeners.change();assert.equal(ui.sel.value,'8');
    assert.deepEqual(rutas(ui),['/clientes?buscar=Juan']);
});
test('no hay conexión directa a proveedor, SUNAT ni token privado en frontend',()=>{
    assert.doesNotMatch(fuente,/api-codart\.cgrt\.org|CODART_API_TOKEN|\/sunat\/|\bfetch\s*\(/i);
});
test('DNI nuevo no consulta FD sin confirmación expresa',async()=>{
    let confirmaciones=0;const ui=iniciar(async()=>({clientes:[]}),()=>{confirmaciones++;return false;});
    await buscar(ui,'12345678');assert.equal(ui.fd.style.display,'inline-block');await ui.fd.listeners.click();
    assert.equal(confirmaciones,1);assert.deepEqual(rutas(ui),['/clientes?buscar=12345678']);
});
test('FD autorizado vuelve a consultar SQL y llama una sola vez al backend, sin guardar automáticamente',async()=>{
    const ui=iniciar(async ruta=>ruta.startsWith('/clientes?')?{clientes:[]}:{datos:{modo:'REAL',nombre_completo:'NOMBRE DE PRUEBA'}},()=>true);
    await buscar(ui,'12345678');await ui.fd.listeners.click();
    assert.deepEqual(rutas(ui),['/clientes?buscar=12345678','/clientes?buscar=12345678','/datos-peru/dni/12345678']);
    assert.equal(ui.registrar.style.display,'inline-block');assert.equal(ui.sel.value,'');
    assert.ok(ui.llamadas.every(c=>!c.opts?.method || c.opts.method==='GET'));
});
test('cliente encontrado en segunda comprobación evita FD',async()=>{
    let count=0;const ui=iniciar(async()=>({clientes:++count===1?[]:[cliente]}),()=>true);
    await buscar(ui,'12345678');await ui.fd.listeners.click();assert.equal(ui.sel.value,'7');
    assert.deepEqual(rutas(ui),['/clientes?buscar=12345678','/clientes?buscar=12345678']);
});
test('error SQL en segunda comprobación bloquea FD',async()=>{
    let count=0;const ui=iniciar(async()=>{if(++count===1)return {clientes:[]};throw Error('SQL no disponible');},()=>true);
    await buscar(ui,'12345678');await ui.fd.listeners.click();
    assert.deepEqual(rutas(ui),['/clientes?buscar=12345678','/clientes?buscar=12345678']);assert.equal(ui.sel.value,'');
});
