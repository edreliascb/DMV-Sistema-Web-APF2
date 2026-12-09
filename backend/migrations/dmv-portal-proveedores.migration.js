'use strict';
const fs=require('node:fs'),path=require('node:path');
async function main(){
 const {obtenerPool}=require('../config/db'); const pool=await obtenerPool();
 try {
  const r=await pool.request().query('SELECT DB_NAME() AS nombre'); const db=r.recordset[0].nombre;
  console.log('Base efectiva: '+db);
  if(!process.argv.includes('--aplicar')){console.log('Solo comprobacion. Para crear 2 tablas nuevas, realiza respaldo y usa --aplicar --base='+db);return;}
  if(!process.argv.includes('--base='+db))throw Error('Confirma el nombre exacto de la base efectiva.');
  const sql=fs.readFileSync(path.join(__dirname,'../../database/migracion_dmv_portal_proveedores.sql'),'utf8');
  await pool.request().batch(sql); console.log('Migracion de portal de proveedores completada. No se insertaron registros.');
 } finally {await pool.close();}
}
main().catch(e=>{console.error('Migracion detenida: '+e.message);process.exitCode=1;});
