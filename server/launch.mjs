export class LaunchError extends Error {
  constructor(message,code='validation'){super(message);this.name='LaunchError';this.code=code;}
}
const fail=message=>{throw new LaunchError(message);};
const accounts={cash:'Наличные',bank:'Расчётный счёт / карта'};

// The counted balance is independent of the ledger. Only include real
// Remobile movements. A transfer has one leg here and a reversal is another
// signed entry, so neither the original nor its correction may be dropped.
function reconcileOpening(transactions,account,currentAmount,amount){
  if(!Number.isSafeInteger(currentAmount)||currentAmount<0)fail('Укажите фактическую сумму в копейках.');
  let net=0;
  for(const entry of transactions){
    if(entry.account!==account||entry.legacy||entry.kind==='opening')continue;
    if(!['in','out'].includes(entry.direction)||!Number.isSafeInteger(entry.amount)||entry.amount<0){
      fail('Проверьте движения выбранной кассы. Расчёт недоступен.');
    }
    net+=entry.direction==='in'?entry.amount:-entry.amount;
    if(!Number.isSafeInteger(net))fail('Сумма движений выходит за пределы точного расчёта.');
  }
  const expected=currentAmount-net;
  if(expected<0)fail('Начальный остаток получился отрицательным. Сверьте фактическую сумму и операции кассы.');
  if(expected!==amount)throw new LaunchError('Сумма не совпадает с движениями кассы. Обновите данные и повторите сверку.','opening_mismatch');
}

export function applyOpeningBalance(original,payload,now=new Date().toISOString(),actor='Сотрудник'){
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||typeof payload.account!=='string'||!Object.hasOwn(accounts,payload.account))fail('Выберите кассу для начального остатка.');
  const {account,amount}=payload;
  if(!Array.isArray(original?.transactions)||!Array.isArray(original?.activity))fail('База не подготовлена к сохранению остатка.');
  if(Object.hasOwn(original.openingBalances||{},account)||original.transactions.some(t=>t.kind==='opening'&&t.account===account))throw new LaunchError('Начальный остаток этой кассы уже сохранён. Повторное внесение недоступно.','already_initialized');
  // Old clients submit the opening itself, without a counted balance.
  const counted=Object.hasOwn(payload,'currentAmount');
  if(counted)reconcileOpening(original.transactions,account,payload.currentAmount,amount);
  if(!Number.isSafeInteger(amount)||amount<0)fail('Начальный остаток должен быть неотрицательной суммой в копейках.');
  if(amount>10000000000)fail('Начальный остаток превышает 100 000 000 ₽. Сверьте сумму и операции.');
  if(payload.reason!==undefined&&(typeof payload.reason!=='string'||payload.reason.length>300))fail('Примечание к остатку должно содержать не более 300 символов.');
  if(typeof actor!=='string'||actor.length>200||!actor.trim())fail('Не удалось определить сотрудника.');
  if(typeof now!=='string'||!Number.isFinite(Date.parse(now)))fail('Некорректное время сохранения остатка.');
  const at=new Date(now).toISOString(),reason=payload.reason?.trim()||'Остаток на начало работы в Remobile',state=structuredClone(original);
  const transactionId=amount>0?`tx_${crypto.randomUUID()}`:null;
  state.openingBalances={...state.openingBalances,[account]:{account,amount,at,reason,actor:actor.trim(),transactionId,
    ...(counted?{currentAmount:payload.currentAmount}:{})}};
  if(transactionId)state.transactions.unshift({id:transactionId,kind:'opening',direction:'in',account,amount,at,category:'Начальный остаток',description:reason,actor:actor.trim()});
  state.activity.unshift({id:`ev_${crypto.randomUUID()}`,entityId:'finance',message:`Сохранён начальный остаток кассы «${accounts[account]}»`,actor:actor.trim(),at});
  return state;
}

const secretNames=new Set(['token','accesstoken','refreshtoken','idtoken','password','passwd','secret','clientsecret','apikey','privatekey','credential','credentials','authorization','cookie','cookies','siwcbypassbearertoken','oaisitesauthorization']);
export function redactBackupSecrets(value){
  if(Array.isArray(value))return value.map(redactBackupSecrets);
  if(!value||typeof value!=='object')return value;
  return Object.fromEntries(Object.entries(value).filter(([key])=>!secretNames.has(key.toLowerCase().replace(/[^a-z0-9]/g,''))).map(([key,item])=>[key,redactBackupSecrets(item)]));
}
async function watermark(db,table){const result=await db.prepare(`SELECT COALESCE(MAX(rowid),0) AS lastRowId,COUNT(*) AS n FROM ${table}`).first();return {lastRowId:Number(result?.lastRowId||0),count:Number(result?.n||0)};}
async function* exportRows(db,table,lastRowId){let after=0;while(after<lastRowId){const page=await db.prepare(`SELECT rowid AS backupRowId,* FROM ${table} WHERE rowid>? AND rowid<=? ORDER BY rowid LIMIT 80`).bind(after,lastRowId).all();if(!page.results.length)throw new LaunchError('Во время выгрузки изменился архив. Повторите скачивание.','archive_changed');for(const row of page.results){after=Number(row.backupRowId);const {backupRowId,...record}=row;if(table==='remobile_legacy')record.data=JSON.parse(record.data);yield redactBackupSecrets(record);}}}

// Streaming keeps the archive out of a single large object/string in the Worker.
// Table names above are constants, never request parameters.
export async function createBackupResponse(db,mode,{now=new Date().toISOString()}={}){
  if(mode!=='real')throw new LaunchError('Неизвестная база.');
  if(!db)throw new LaunchError('Общая база временно недоступна.','database_unavailable');
  const row=await db.prepare('SELECT revision,data,updated_at FROM remobile_workspaces WHERE id=?').bind(mode).first();
  if(!row)throw new LaunchError('База ещё не создана. Сначала откройте её в приложении.','workspace_missing');
  const workspace={revision:Number(row.revision),updatedAt:row.updated_at,state:redactBackupSecrets(JSON.parse(row.data))};
  // Real archives are independent of the operational JSON and must be exported
  // in full, including interrupted runs. Demo exports never touch these tables.
  const imports=mode==='real'?await watermark(db,'remobile_imports'):{lastRowId:0,count:0};
  const records=mode==='real'?await watermark(db,'remobile_legacy'):{lastRowId:0,count:0};
  const exportedAt=new Date(now).toISOString();
  const meta={format:'remobile-backup-v1',exportedAt,mode,consistency:'workspace_revision_and_archive_rowid_watermarks',counts:{importRuns:imports.count,legacyRecords:records.count},watermarks:{imports:imports.lastRowId,legacyRecords:records.lastRowId}};
  async function* chunks(){
    yield JSON.stringify(meta).slice(0,-1)+',"workspace":'+JSON.stringify(workspace)+',"imports":[';
    let first=true;for await(const item of exportRows(db,'remobile_imports',imports.lastRowId)){yield (first?'':',')+JSON.stringify(item);first=false;}
    yield '],"records":[';first=true;for await(const item of exportRows(db,'remobile_legacy',records.lastRowId)){yield (first?'':',')+JSON.stringify(item);first=false;}
    yield ']}';
  }
  const iterator=chunks(),encoder=new TextEncoder();
  const stream=new ReadableStream({async pull(controller){try{const next=await iterator.next();if(next.done)controller.close();else controller.enqueue(encoder.encode(next.value));}catch(error){controller.error(error);}},async cancel(){await iterator.return();}});
  const filename=`Remobile-${mode}-${exportedAt.replace(/[:.]/g,'-')}.json`;
  return new Response(stream,{headers:{'Content-Type':'application/json; charset=utf-8','Content-Disposition':`attachment; filename="${filename}"`,'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
}
