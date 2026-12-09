 'use strict';
const v=require('../services/dmv-respaldos.service');
async function main(){const o=v.args(process.argv.slice(2));const {obtenerPool}=require('../config/db');const original=await obtenerPool();let pool;try{if(o.modo==='diagnostico'){await v.run(original,o);return;}const sql=require('mssql');if(!original.config)throw Error('Configuración del pool no compatible. Usa SSMS con una cuenta de respaldo.');pool=await new sql.ConnectionPool({...original.config,requestTimeout:30*60*1000,pool:{max:1,min:0,idleTimeoutMillis:30000}}).connect();await v.run(pool,o);}finally{try{if(pool)await pool.close();}finally{await original.close();}}}
main().catch(e=>{console.error('Operación no completada: '+e.message);process.exitCode=1;});
