// Integer kopeks only. BigInt avoids a rounding error in the intermediate
// product when a large sale-wide discount is distributed across several lines.
export function cumulativeShare(amount,units,total){
  return Number(BigInt(amount)*BigInt(units)/BigInt(total));
}

export function remainingUnits(line){
  return line.quantity-(line.returned??0);
}

const invalid=error=>({lines:[],amountKopeks:0,discountKopeks:0,grossKopeks:0,error});
export function refundQuote(sale,request,{availableKopeks}={}){
  if(!sale)return invalid('Продажа не найдена. Откройте список продаж заново.');
  const remaining=sale.totalKopeks-(sale.refundedKopeks??0);
  if(!Number.isSafeInteger(remaining)||remaining<=0)return invalid('Сумма продажи уже полностью возвращена.');
  if(!Array.isArray(request?.lines)||!request.lines.length)return invalid('Укажите количество хотя бы у одной позиции.');
  if(request.lines.length>sale.lines.length)return invalid('Проверьте список позиций возврата.');
  const seen=new Set(),lines=[];
  let amountKopeks=0,grossKopeks=0;
  for(const item of request.lines){
    const line=sale.lines.find(x=>x.id===item?.lineId);
    if(!line)return invalid('Позиция продажи не найдена.');
    if(seen.has(line.id))return invalid('Позиция возврата повторяется.');
    seen.add(line.id);
    const count=item.quantity,returned=line.returned??0;
    if(!Number.isSafeInteger(count)||count<=0)return invalid('Укажите целое количество больше нуля.');
    if(count>remainingUnits(line))return invalid('Количество больше доступного к возврату. Проверьте уже возвращённые позиции.');
    if(!Number.isSafeInteger(line.netKopeks)||line.netKopeks<0||!Number.isSafeInteger(line.unitPriceKopeks)||
       !Number.isSafeInteger(line.quantity)||line.quantity<=0||!Number.isSafeInteger(returned)||returned<0){
      return invalid('Неполные данные позиции. Проверьте карточку продажи.');
    }
    const value=cumulativeShare(line.netKopeks,returned+count,line.quantity)-cumulativeShare(line.netKopeks,returned,line.quantity);
    lines.push({lineId:line.id,quantity:count,amountKopeks:value,restock:item.restock===true&&Boolean(line.materials?.length)});
    amountKopeks+=value;
    grossKopeks+=line.unitPriceKopeks*count;
  }
  if(!Number.isSafeInteger(amountKopeks)||amountKopeks>remaining||amountKopeks>grossKopeks){
    return invalid('Сумма возврата превышает остаток оплаты. Обновите карточку продажи.');
  }
  const result={amountKopeks,grossKopeks,discountKopeks:grossKopeks-amountKopeks,lines,error:''};
  if(amountKopeks<=0)result.error='После скидки сумма равна нулю. Выберите позиции с положительной суммой возврата.';
  else if(!['cash','bank'].includes(request.account))result.error='Выберите кассу возврата.';
  else if(availableKopeks!==undefined&&availableKopeks<amountKopeks)result.error='В выбранной кассе недостаточно денег. Проверьте кассу и количество.';
  else if(typeof request.reason!=='string'||!request.reason.trim())result.error='Укажите причину возврата.';
  else if(request.reason.trim().length>300)result.error='Сократите причину до 300 символов.';
  return result;
}
