// Only cash-desk entries are reversible here. A document has its own lifecycle.
export function reversible(t){
  return Boolean(t?.id && !t.legacy && !t.reversedAt && !t.reversesId && !t.originalKind
    && !t.orderId && !t.saleId && !t.purchaseId && !t.payrollAllocations
    && Number.isSafeInteger(t.amount) && t.amount>0 && ['cash','bank'].includes(t.account)
    && (t.kind==='transfer' ? t.transferId && ['in','out'].includes(t.direction)
      : !t.transferId && (t.kind==='expense' && t.direction==='out' || t.kind==='contribution' && t.direction==='in')));
}

// Use the full ledger even when only one side is visible under a filter.
// The recipient is debited first so the normal insufficient-funds guard applies.
export function reversalLines(transactions,selected){
  if(!reversible(selected))return [];
  if(selected.kind!=='transfer')return [selected];
  const pair=transactions.filter(t=>t.transferId===selected.transferId);
  if(pair.length!==2||!pair.every(t=>t.kind==='transfer'&&reversible(t)))return [];
  const incoming=pair.find(t=>t.direction==='in'),outgoing=pair.find(t=>t.direction==='out');
  if(!incoming||!outgoing||incoming.id===outgoing.id||incoming.account===outgoing.account||incoming.amount!==outgoing.amount)return [];
  return [incoming,outgoing];
}
