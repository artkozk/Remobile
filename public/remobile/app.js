import {orderPartComponent} from './service-components.js';
import {previewFile,readPriceFile} from './catalog-file.js';
import {orderReturn,noteDrafts} from './order-return.js';
import {guardEditor,guardSettings} from './form-exit.js';
import {apiFetch} from './http-client.js';
import {issueForm,refreshIssue} from './issue.js';
import {mountSmart48} from './smart48-status.js';
import {installTransfer} from './transfer.js';
import {prepareTables} from './table-labels.js';
import {applyAccess,mountStaff,canPage} from './staff.js';
import {canManagePortal,mountPortal,ensurePrintCustomer} from './portal-staff.js';
import {mountSaleSuggestions,checkSaleStock} from './sale-suggest.js';
import {saleForm,readSaleDraft,salePayload,refreshSaleTotals,refreshSaleRefund,saleDetail,saleRefundForm,saleReceipt} from './sales-ui.js';
import {canonicalDevice} from './device-model.js';
import {updateIntakeWorks,normalizeIntakeWork} from './intake-work.js';
import {deviceInputValues,installDeviceSuggestions} from './device-suggestions.js';
import {closeChoices,enhanceChoices,refreshChoice} from './choices.js';
import {procurementPane} from './procurement-ui.js';
import {purchaseDetail} from './purchases-ui.js';
import {matchingParts,modelCatalog,updateCatalogResults,supplierPriceInfo,refreshAttachment} from './repair-flow.js';
import {publicOffers} from './supplier-ui.js';
import {STATUS,ACTIVE,total,paid,available,purchaseTotal,purchasePaid,rub,isClosed} from './shared.js';
import {e,icon,download,csvDownload,today,options} from './ui-utils.js';
import {renderPage,filteredOrders,syncSettings} from './views.js';
import {layout,syncLayout} from './workspace-layout.js';
import {focusedTransactions,reportCsv,transactionDrawer} from './reports.js';
import {projectHistory,accountLabel} from './finance-history.js';
import {reportDetail} from './report-links.js';
import {periodFor} from './report-data.js';
import {payrollAction,payrollChange,payrollRange,payrollForm,payrollPaymentForm,payrollPayload,payrollPaymentPayload,readPayrollDraft,refreshPayrollEditor,refreshPayrollPayment} from './payroll.js';
import {archiveDetail,fetchArchive,importBundle} from './legacy-ui.js';
import {updateOpeningPreview,openingPayload} from './launch.js';
import {printDocument,printHtml,printMarkup,printTitles,issuePrintKinds,matchesPrintCustomer,printRevision} from './print.js';
import {intakeCopies,bindIntakePrint} from './intake-print.js';
import {cabinetAddress} from './print-values.js';
import {setupSuggestions} from './order-suggest.js';
import {applyColumnControl} from './order-columns.js';
import {editSelection,loadSelection,markModified} from './order-presets.js';
import {stageMenu,loadOrderColumns,changeOrderColumns,moveOrderColumn} from './orders-list.js';
import {paymentForm,stockIntake,stockDetail,writeoffForm,purchaseForm,financeForm,importForm,clientDetail,activityDetail,helpDetail,frame} from './forms.js';
import {orderDetail,orderWorkForm} from './order-card.js';
import {installStockPicker} from './stock-picker.js';
import {installWorkPicker} from './work-picker.js';
import {installWorkOffers,submittedComponent} from './work-offers.js';
import {installSalePayment} from './sales-ui.js';
import {installIntakeValidation,intakeReady,showIntakeDate} from './intake-validation.js';
import {intakeForm,refreshIntakeClients,installIntakeLists} from './intake.js';
import {chooseIntakePart,receiveForOrderForm,refreshIntakeStock,selectedIntakePart,stopIntakeRecommendations,stockReceiptPayload,updateSelectedIntakeOffer} from './linked-stock.js';
import {editOrder,partsPicker,attachForm} from './repair-flow.js';
const root=document.getElementById('app'),dialog=document.getElementById('drawer'),drawer=document.getElementById('drawer-body');
// CSS viewport units include the reserved scrollbar in some browsers only.
// Measure the outer lane, never the current table or its rows.
function measureWindowGutter(){
  const width=Math.max(0,window.innerWidth-document.body.clientWidth);
  root.style.setProperty('--window-gutter',width+'px');
}
measureWindowGutter();
window.addEventListener('resize',measureWindowGutter);
const mode='real';
let wasTraining=false;
try{wasTraining=localStorage.getItem('remobile.mode')==='demo';}catch{}
if(wasTraining){
  // Never silently switch a training session to the real cash desk.
  root.innerHTML=`<section class="boot" aria-labelledby="office-start">
    <h1 id="office-start">Учебная база закрыта</h1>
    <p>В рабочей базе заказы, оплаты и списания сохраняются сразу.</p>
    <button class="btn primary" type="button" id="enter-office">Открыть рабочую базу</button>
  </section>`;
  await new Promise(resolve=>root.querySelector('#enter-office').addEventListener('click',resolve,{once:true}));
  try{localStorage.removeItem('remobile.mode');}catch{}
  root.innerHTML='<div class="boot" role="status">Открываем рабочую базу…</div>';
}
let publicResult=null,publicLoading=false,publicError='',supplierRequest=0,supplierController=null,supplierTimer;
let state=null,revision=0,busy=false,loadError='',ui={page:'orders',status:'repair',q:'',view:'table',master:'',showFilters:false,stockTab:'stock',low:false,supplier:'',purchaseStatus:'active',financeTab:'cash',financeRange:'all',reportRange:'month',archiveReady:false,mobile:false},open=null;
installIntakeValidation(drawer);
installStockPicker(drawer,()=>state);
installWorkPicker(drawer,()=>!busy&&guard.allow(),refreshChoice);
installSalePayment(drawer);
const drafts=noteDrafts(drawer);
const guard=guardEditor(dialog);
const settingsGuard=guardSettings(root);
const navigation=orderReturn({root,dialog,show,close,canLeave:()=>!busy&&guard.allow()});
function userPreferences(){
  const key=[mode,ui.session?.id,ui.session?.role,ui.session?.scope].join('.');
  if(key===ui.preferenceKey)return;
  clearLedger();drafts.clear();ui.preferenceKey=key;
  ui.orderColumns=loadOrderColumns(key);loadSelection(ui,state);
}
const stagePopover=document.createElement('div');stagePopover.id='status-popover';stagePopover.className='stage-popover desk-stage-popover';stagePopover.setAttribute('role','menu');stagePopover.hidden=true;document.body.append(stagePopover);
let stageAnchor=null,stageOrderId=null;
let loadVersion=0,archiveFetch,reportFetch,historyFetch,renderedPage='';
function hideStageMenu(restore=false){const anchor=stageAnchor;stageAnchor?.setAttribute('aria-expanded','false');stagePopover.hidden=true;stagePopover.innerHTML='';stageAnchor=null;stageOrderId=null;if(restore&&anchor?.isConnected)anchor.focus();}
function showStageMenu(anchor){
  const order=state.orders.find(o=>o.id===anchor.dataset.id);if(!order)return;
  if(stageOrderId===order.id){hideStageMenu(true);return;}hideStageMenu();
  stageAnchor=anchor;stageOrderId=order.id;anchor.setAttribute('aria-expanded','true');
  stagePopover.innerHTML=stageMenu(order);applyAccess(stagePopover,ui.session);stagePopover.setAttribute('aria-label','Этап заказа '+order.number);stagePopover.hidden=false;
  const rect=anchor.getBoundingClientRect(),width=stagePopover.offsetWidth,height=stagePopover.scrollHeight;
  const below=innerHeight-rect.bottom-13,above=rect.top-13,flip=below<height&&above>below;
  const maxHeight=Math.max(0,flip?above:below);
  stagePopover.style.maxHeight=maxHeight+'px';
  stagePopover.style.left=Math.max(8,Math.min(rect.left,innerWidth-width-8))+'px';
  stagePopover.style.top=(flip?rect.top-Math.min(maxHeight,stagePopover.offsetHeight)-5:rect.bottom+5)+'px';
  stagePopover.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function toast(message,error=false,group=''){
  const host=document.getElementById('toasts');
  // Successive changes of stage should never cover several rows on a phone.
  // Errors and confirmations of each payment keep their own full lifetime.
  if(group&&!error)for(const prior of host.children){
    if(prior.dataset.group===group){prior.remove();break;}
  }
  const el=document.createElement('div');
  if(group&&!error)el.dataset.group=group;
  el.className='toast'+(error?' error':'');
  el.textContent=message;
  host.append(el);
  setTimeout(()=>el.remove(),6500);
}
async function api(options={},query=''){
  const res=await apiFetch('/api/workspace?mode='+mode+query,{cache:'no-store',...options});
  let data;
  try{data=await res.json();}
  catch{throw Object.assign(new Error('Сервер не вернул данные. Проверьте подключение и обновите страницу.'),{unconfirmed:true});}
  if(res.status===401)throw new Error('Войдите заново.');
  if(data.session)ui.session=data.session;
  if(res.status===409&&data.state){
    state=data.state;revision=data.revision;ui.archiveReady=true;render(true);
    throw new Error('Данные изменились у другого сотрудника. База обновлена. Проверьте данные и повторите действие.');
  }
  if(!res.ok)throw Object.assign(new Error(data.error||'Не удалось выполнить действие.'),{
    code:data.code,latestOffer:data.latestOffer,latestPriceKopeks:data.latestPriceKopeks,unconfirmed:res.status>=500,
  });
  return data;
}
async function load(){
  const version=++loadVersion,initial=mode==='real'&&!state;
  historyFetch?.abort();
  try{
    // Bound only the opening GET, including an explicit switch of workspace.
    // An in-progress command, open draft or background refresh must be left alone.
    const opening=!state&&typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(30000)}:{};
    const d=await api(opening,initial?'&view=active':'');
    if(version!==loadVersion)return;
    // Replace both data sources together. A failed refresh must not silently
    // export a shorter list than the one the operator is still looking at.
    clearLedger(false);
    state=d.state;revision=d.revision;loadError='';ui.archiveReady=!initial;ui.archiveError='';
    render(Boolean(renderedPage));
    if(initial)requestAnimationFrame(()=>setTimeout(()=>void loadHistory(version),100));
    if(ui.page==='reports')void refreshReport();if(ui.page==='overview')void refreshOverview();
  }catch(err){
    if(version!==loadVersion)return;
    loadError=err.message;
    if(state){toast(loadError,true);return;}
    if(err instanceof TypeError||err.name==='TimeoutError')loadError='Не удалось загрузить данные. Проверьте подключение к интернету и попробуйте ещё раз.';
    root.innerHTML='<div class="error-screen"><h1>Не удалось открыть Remobile</h1><p>'+e(loadError)+'</p><button class="btn primary" data-action="refresh">Повторить</button></div>';
  }
}
function refreshClientHistory(){
  if(ui.page!=='clients'&&open?.type!=='client')return;
  const active=document.activeElement;
  const container=active.closest('.client-list,[data-view="client"]');
  const action=container&&active.dataset.action;
  const key=active.dataset.key,id=active.dataset.id;
  const visits=open?.type==='client'?[...drawer.querySelectorAll('.visit-payments[data-id]')].map(el=>({
    id:el.dataset.id,expanded:el.open,focused:el.querySelector('summary')===active
  })):[];
  if(ui.page==='clients')render(true);
  if(open?.type==='client'){
    renderDrawer();
    for(const el of drawer.querySelectorAll('.visit-payments[data-id]')){
      const visit=visits.find(item=>item.id===el.dataset.id);
      if(visit?.expanded)el.open=true;
      if(visit?.focused)el.querySelector('summary')?.focus({preventScroll:true});
    }
  }
  if(action){
    const region=container.matches('.client-list')?root.querySelector('.client-list'):drawer;
    [...(region?.querySelectorAll('button[data-action]')||[])].find(el=>
      el.dataset.action===action&&el.dataset.key===key&&el.dataset.id===id
    )?.focus({preventScroll:true});
  }
}
async function loadHistory(version){
  if(version!==loadVersion||ui.archiveReady)return;
  const controller=new AbortController();historyFetch=controller;
  try{
    const d=await api({signal:controller.signal},'&view=history');
    if(version!==loadVersion||controller.signal.aborted||ui.archiveReady)return;
    if(d.revision>revision){
      const latest=await api({signal:controller.signal});
      if(version!==loadVersion||controller.signal.aborted||latest.revision<revision||ui.archiveReady)return;
      state=latest.state;revision=latest.revision;
    }else{
      const known=new Set([...state.orders,...(state.deletedOrders||[])].map(order=>order.id));
      state={...state,orders:[...state.orders,...d.orders.filter(order=>order.legacy&&!known.has(order.id))],legacyCounts:d.legacyCounts};
    }
    ui.archiveReady=true;
    if(ui.page==='orders'){
      renderRegion('.orders-panel');
      const status=root.querySelector('.order-archive-status');
      if(status)status.textContent='';
    }
    refreshClientHistory();
    refreshIntakeClients(drawer.querySelector('.intake-compact')?.closest('form'));
    if(open?.type==='sale')drawer.querySelector('#sale-form')?.dispatchEvent(new Event('sale-history'));
  }catch(err){if(!controller.signal.aborted&&version===loadVersion&&!ui.archiveReady){ui.archiveError='Архив не загрузился. Обновите базу.';if(ui.page==='orders')render(true);refreshClientHistory();}}
}
function stableScroll(element){
  return element?[element.scrollLeft,element.scrollTop]:null;
}
function applyScroll(element,position){if(element&&position){element.scrollLeft=position[0];element.scrollTop=position[1];}}
let ledgerFetch;
function clearLedger(resetFilters=true){
  ledgerFetch?.abort();ledgerFetch=null;
  ui.ledger=null;ui.ledgerError=false;ui.ledgerLoading=false;
  if(resetFilters){ui.financeSource='';ui.financeCategory='';ui.financePage=0;}
}
function needsLedger(){
  const showsHistory=ui.page==='payroll'||(ui.page==='finance'&&ui.financeTab==='transactions');
  return mode==='real'&&showsHistory&&canPage(ui.session,'finance')&&state?.legacyCounts?.transactions>0;
}
async function loadLedger(){
  const controller=ledgerFetch=new AbortController(),key=ui.preferenceKey;
  ui.ledgerLoading=true;
  try{
    const response=await apiFetch('/api/finance/history',{signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(controller.signal.aborted||key!==ui.preferenceKey)return;
    if(!Array.isArray(data.records)||data.records.length!==state?.legacyCounts?.transactions)throw Error();
    ui.ledger=projectHistory(data.records);
  }catch{if(!controller.signal.aborted)ui.ledgerError=true;}
  finally{
    if(ledgerFetch===controller){
      ledgerFetch=null;ui.ledgerLoading=false;
      if(needsLedger())render(true);
    }
  }
}
function render(preserve=false,settingsSaved=false){
  if(!state)return;
  const previousPrincipal=ui.preferenceKey;
  userPreferences();
  if(!canPage(ui.session,ui.page))ui.page='orders';
  ui.mode=mode;hideStageMenu();closeChoices();
  if(needsLedger()&&!ui.ledger&&!ui.ledgerLoading&&!ui.ledgerError)void loadLedger();
  const focused=document.activeElement,focusId=preserve?focused?.id:'';
  const selection=focusId&&typeof focused.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd]:null;
  const same=renderedPage===ui.page;
  const restoreSettings=same&&ui.page==='settings'&&!settingsSaved&&previousPrincipal===ui.preferenceKey
    ?settingsGuard.remember():null;
  const table=same?stableScroll(root.querySelector('.table-scroll')):null;
  const y=window.scrollY;
  if(!root.querySelector('.app-shell'))root.innerHTML=layout();
  const shell=root.querySelector('.app-shell'),view=shell.querySelector('#workspace-view');
  syncLayout(shell,ui);
  view.innerHTML=renderPage(state,ui);
  applyAccess(shell,ui.session);
  mountStaff(view,ui.session,{toast,mode,onChange:masters=>{
    ui.session.masters=masters;
    state.settings.employees=[...new Set([...(state.settings.manualEmployees||[]),...masters])];
  }});
  mountSmart48(view,ui.session,mode);
  if(ui.page==='settings')syncSettings(view,ui);
  restoreSettings?.();
  prepareTables(view);
  enhanceChoices(view);
  renderedPage=ui.page;
  applyScroll(root.querySelector('.table-scroll'),table);
  if(same&&window.scrollY!==y)window.scrollTo(0,y);
  if(focusId){const field=document.getElementById(focusId);field?.focus({preventScroll:true});if(selection&&field?.setSelectionRange)field.setSelectionRange(...selection);}
}
function renderRegion(selector){
  const current=root.querySelector(selector);
  if(!current){render(true);return;}
  const template=document.createElement('template');template.innerHTML=renderPage(state,ui);
  const next=template.content.querySelector(selector);
  if(!next)return;
  const scroll=stableScroll(current.querySelector('.table-scroll'));
  if(selector==='.orders-panel'){
    const counts=template.content.querySelectorAll('.desk-tab-count');
    root.querySelectorAll('.desk-tab-count').forEach((el,i)=>{if(counts[i])el.textContent=counts[i].textContent;});
  }
  current.replaceWith(next);
  applyAccess(next,ui.session);
  prepareTables(next);
  enhanceChoices(next);
  applyScroll(next.querySelector('.table-scroll'),scroll);
}
function selectOrderTab(tab){
  if(tab.getAttribute('aria-selected')==='true')return;
  const list=tab.closest('[data-order-tabs]'),previous=list.querySelector('.selected');
  const from=previous?.getBoundingClientRect();
  previous?.classList.remove('selected');previous?.setAttribute('aria-selected','false');
  tab.classList.add('selected');tab.setAttribute('aria-selected','true');
  ui.status=tab.dataset.status;ui.orderOffset=0;markModified(root,ui);
  hideStageMenu();closeChoices();
  renderRegion('.orders-panel');
  const scroller=root.querySelector('.orders-scroll');if(scroller)scroller.scrollTop=0;
  if(from&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const to=tab.getBoundingClientRect();
    const timing=getComputedStyle(tab);
    tab.querySelector('.desk-tab-indicator').animate([
      {transform:`translateX(${from.left-to.left}px) scaleX(${from.width/to.width})`},
      {transform:'none'},
    ],{duration:parseFloat(timing.getPropertyValue('--motion-tab')),easing:timing.getPropertyValue('--motion-easing').trim()});
  }
}
// One portal lookup per print or preview, including the entire issue package. Never
// retain the customer number in the order, a saved snapshot or browser storage.
let printRequest,printSessionEnded=false;
window.addEventListener('remobile-session-ended',()=>{
  printSessionEnded=true;
  printRequest?.abort();
  document.getElementById('print-area')?.replaceChildren();
  if(open?.type==='print-preview')drawer.replaceChildren();
});
function previewStillCurrent(preview){
  return !printSessionEnded&&ui.session?.role!=='technician'&&preview.revision===revision&&preview.operator===ui.preferenceKey&&
    (!preview.options.customerId||canManagePortal(ui.session,mode)&&preview.options.portalOrigin===ui.session.portalOrigin);
}
async function prepareOrderPrint(id,kind,immediate=false,copies=1){
  const order=state.orders.find(item=>item.id===id);
  if(printSessionEnded||ui.session?.role==='technician'||!order||!Object.hasOwn(printTitles,kind))return;
  const operator=canManagePortal(ui.session,mode)&&!order.deletedAt;
  const preview={type:'print-preview',id,kind,documents:[...issuePrintKinds],options:{current:printRevision(state,order,kind)?.current===true,twoCopies:copies===2},loading:operator,
    revision,operator:ui.preferenceKey};
  if(!immediate)show(preview);
  if(operator){
    const source=open,portalOrigin=ui.session.portalOrigin;
    const control=immediate?drawer.querySelector('.order-doc-menu summary'):null;
    const controller=new AbortController();
    printRequest=controller;
    if(!matchesPrintCustomer(order,kind)){
      preview.warning='Получатель сохранённого документа отличается. Печать без ID клиента.';
    }else if(!cabinetAddress(portalOrigin)){
      preview.warning='Адрес кабинета не настроен. Печать без ID клиента.';
    }else{
      try{
        control?.setAttribute('aria-busy','true');
        const customerId=await ensurePrintCustomer(order,controller.signal);
        preview.options={...preview.options,customerId,portalOrigin};
      }catch(error){
        if(controller.signal.aborted||error.status===401)return;
        if(error.status===403||error.status===404){
          preview.blocked='Нет доступа к заказу. Обновите список перед печатью.';
        }else if(error.status===409){
          preview.blocked='Клиент изменился. Обновите заказы и сверьте получателя перед печатью.';
        }else preview.warning='Не удалось подтвердить ID клиента. Документ можно распечатать без ID.';
      }finally{
        control?.removeAttribute('aria-busy');
      }
    }
    if(printRequest!==controller||open!==source||controller.signal.aborted||control&&!control.isConnected)return;
    printRequest=null;
    preview.loading=false;
    if(!previewStillCurrent(preview)||!canManagePortal(ui.session,mode)||!state.orders.includes(order)){
      preview.blocked='Заказ или права изменились. Обновите заказы и проверьте документ заново.';
    }
    if(!immediate)renderDrawer();
    else if(preview.warning||preview.blocked)toast(preview.warning||preview.blocked,true);
  }
  if(immediate&&!preview.blocked)printDocument(state,order,kind,mode,undefined,preview.options);
}
function printPreview(o,preview){
  if(!previewStillCurrent(preview))preview.blocked='Данные изменились. Откройте документ заново.';
  const {kind,documents,options,warning,blocked,loading}=preview;
  const variant=printRevision(state,o,kind);
  const versions=variant?`<label class="check-line print-version"><input type="checkbox" name="current" ${options.current?'checked':''}>${variant.label}</label>`:'';
  const choice=kind==='package'?issuePrintKinds.map(key=>
    `<label class="check-line"><input type="checkbox" name="document" value="${key}" ${documents.includes(key)?'checked':''}>${printTitles[key]}</label>`).join(''):'';
  const body=loading?'<p role="status">Проверяем ID клиента…</p>':blocked?`<p class="negative" role="alert">${e(blocked)}</p>`:
    `${warning?`<p class="print-warning" role="status">${e(warning)}</p>`:''}
      <div class="print-options" role="group" aria-label="Настройки печати">${choice}${versions}
        <label class="check-line"><input type="checkbox" name="twoCopies" ${options.twoCopies?'checked':''}>Два экземпляра</label>
      </div><div class="print-preview">${printMarkup(state,o,kind,mode,documents,options)}</div>`;
  return frame(printTitles[kind],'Предпросмотр печати',body,{back:o.id,
    footer:`<button type="button" class="btn primary" data-action="print-execute" ${loading||blocked?'disabled':''}>${icon('print')}Печать / PDF</button>`});
}
drawer.addEventListener('change',event=>{
  const field=event.target;
  if(field.form?.id==='finance-transfer-form'&&['from','to'].includes(field.name)){
    const other=field.form.elements.namedItem(field.name==='from'?'to':'from');
    other.value=field.value==='cash'?'bank':'cash';
    refreshChoice(other);
    return;
  }
  const controls=event.target.closest('.print-options');
  if(!controls||open?.type!=='print-preview')return;
  if(!previewStillCurrent(open))return renderDrawer();
  const order=state.orders.find(o=>o.id===open.id);
  open.documents=[...controls.querySelectorAll('input[name=document]:checked')].map(element=>element.value);
  open.options.twoCopies=controls.querySelector('input[name=twoCopies]').checked;
  open.options.current=!!controls.querySelector('input[name=current]:checked');
  const html=printMarkup(state,order,open.kind,mode,open.documents,open.options);
  drawer.querySelector('.print-preview').innerHTML=html||'<p role="status">Выберите хотя бы один документ.</p>';
  drawer.querySelector('[data-action=print-execute]').disabled=!html;
});
function show(config){
  printRequest?.abort();
  if(ui.mobile)toggleMobile(false);
  hideStageMenu();stopSupplierRequest();
  if(config.type==='order'){
    ui.selectedOrderId=config.id;
    for(const row of root.querySelectorAll('.orders-table tbody tr'))row.classList.toggle('selected',row.dataset.id===config.id);
  }
  if(config.type==='picker'){publicResult=null;publicError='';}
  if(config.type==='attach'){
    const source=config.source==='stock'?state.stock:config.source==='supplier'?(publicResult?.offers||[]):state.catalog;
    const part=source.find(item=>item.id===config.id&&(!config.supplierId||item.supplierId===config.supplierId));
    config.part=part?structuredClone(part):null;
    if(part?.source==='public-live'||config.source==='supplier'){
      config.expectedPriceKopeks=part?.price;config.supplierId=part?.supplierId;config.query=part?.query||config.query;
    }
  }
  navigation.enter(config,open);
  const switching=dialog.open;
  open=config;renderDrawer();if(!dialog.open)dialog.showModal();
  // showModal handles the first entry. A nested view replaces the focused
  // node, so announce the new title before the first control, never Submit.
  if(switching&&!drawer.contains(document.activeElement)){
    const title=drawer.querySelector('.drawer-header h2')||drawer.querySelector('h2');
    if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
    else drawer.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  if(!matchMedia('(max-width:640px), (pointer:coarse)').matches){
    if(config.type==='intake')drawer.querySelector('[name="customer"]')?.focus({preventScroll:true});
  }
  if(config.type==='picker'&&mode==='real'){
    const order=state.orders.find(item=>item.id===config.id);
    if(order?.device)void lookupSuppliers(order.device,order.id);
  }
}
let disposePortal;
window.addEventListener('pagehide',()=>{printRequest?.abort();disposePortal?.();});
function close(){if(busy||!dialog.open)return;printRequest?.abort();if(open?.type==='print-preview')drawer.replaceChildren();stopSupplierRequest();disposePortal?.();disposePortal=null;dialog.close();open=null;navigation.leave();}
function stopSupplierRequest(){clearTimeout(supplierTimer);stopIntakeRecommendations();supplierRequest++;supplierController?.abort();publicLoading=false;ui.publicLoading=false;}
function refreshIntake(form){
  if(!form?.isConnected)return;
  const order=open?.type==='edit'?state.orders.find(item=>item.id===open.id)||open.record:null;
  if(order&&isClosed(order))return;
  refreshIntakeStock(form,state,order,mode==='real');
}
function renderDrawer(){if(!open||!state)return;const o=state.orders.find(o=>o.id===open.id)||open.record,p=state.stock.find(p=>p.id===open.id),b=state.purchases.find(b=>b.id===open.id);let html='';
  if(open.type==='sale')html=saleForm(state,open.draft);
  if(open.type==='sale-detail')html=saleDetail(state,(state.sales||[]).find(x=>x.id===open.id));
  if(open.type==='sale-refund')html=saleRefundForm(state,(state.sales||[]).find(x=>x.id===open.id));
  if(open.type==='intake')html=intakeForm(state,ui.preferenceKey);
  if(open.type==='order-stock-receipt')html=receiveForOrderForm(state,o);
  if(open.type==='order'){
    const removed=state.deletedOrders?.find(order=>order.id===open.id);
    html=removed?frame('Удалённый заказ #'+e(removed.number),'',`<p>${e(removed.device)} · ${e(removed.customer)}</p>`,{footer:`<button type="button" class="btn primary" data-action="order-restore" data-id="${e(removed.id)}">Восстановить заказ</button>`})
      :orderDetail(state,o,open.tab,open.editingDevice);
  }
  if(open.type==='order-delete'&&o)html=frame('Удалить заказ #'+e(o.number),'',`<p>Заказ попадёт в раздел «Удалённые». Резерв запчастей освободится.</p><p class="cell-sub">${e(o.device)} · ${e(o.customer)}</p>`,{form:'order-delete-form',submit:'Удалить заказ',back:o.id});
  if(open.type==='order-reopen'&&o)html=frame('Вернуть заказ в работу','Заказ № '+e(o.number),
    `<label class="field"><span>Что сделать с деталями?</span><select name="stock">${options([['installed','Оставить установленные детали в заказе'],['reserve','Отменить ошибочное списание и вернуть детали в резерв']],'installed')}</select></label>`,
    {form:'order-reopen-form',submit:'Вернуть в работу',back:o.id});
  if(open.type==='order-part-receive'&&o){
    const part=o.parts.find(item=>item.id===open.lineId);
    if(part)html=frame('Отметить получение детали',e(part.name),
      `<label class="field"><span>Закупочная цена, ₽</span><input name="unitCost" type="number" min="0" step="0.01" value="${part.unitCost/100}" required></label>`,
      {form:'order-part-receive-form',submit:'Отметить получение',back:o.id});
  }
  if(open.type==='print-preview'&&o)html=printPreview(o,open);
  if(open.type==='transaction-detail'||open.type==='finance-reverse')html=transactionDrawer(state,ui,open,frame);
  if(open.type==='archive-record')html=archiveDetail(open.record);
  if(open.type==='payroll')html=payrollForm(state,o,open.draft??null);
  if(open.type==='payroll-pay')html=payrollPaymentForm(state,open.employee||'',open.period,open.query);
  if(open.type==='edit')html=editOrder(state,o);
  if(open.type==='issue'){
    open.issueState=o&&!state.orders.some(order=>order.id===o.id)?{...state,orders:[{...o,legacy:true},...state.orders]}:state;
    html=issueForm(open.issueState,o);
  }
  if(['payment','refund','return'].includes(open.type)){
    const paymentState=o&&!state.orders.some(order=>order.id===o.id)?{...state,orders:[{...o,legacy:true},...state.orders]}:state;
    html=paymentForm(paymentState,o,open.type);
  }
  if(open.type==='picker')html=partsPicker(state,o,open.q||'',{...open,publicResult,publicLoading,publicError});
  if(open.type==='purchase-detail')html=purchaseDetail(state,b);
  if(open.type==='attach')html=attachForm(state,open.part,open.source,open.orderId,open.quote||{});
  if(open.type==='procurement')html=frame('Проверка и оформление','З-'+b?.number,procurementPane(state,b,open.prepared,{loading:open.loading,error:open.error}));
  if(open.type==='stock-intake')html=stockIntake(state);if(open.type==='stock')html=stockDetail(state,p);if(open.type==='writeoff')html=writeoffForm(state,p);
  if(['purchase-confirm','purchase-receive','purchase-pay'].includes(open.type))html=purchaseForm(state,b,open.type.slice(9));
  if(open.type.startsWith('finance-')&&open.type!=='finance-reverse')html=financeForm(state,open.type.slice(8));
  if(open.type==='report-detail')html=reportDetail(state,ui,open,frame);
  if(open.type==='import')html=importForm();if(open.type==='client')html=clientDetail(state,open.key,ui);if(open.type==='activity')html=activityDetail(state,ui.session);if(open.type==='help')html=helpDetail(ui.session);
  const portal=canManagePortal(ui.session,mode);
  if(open.type==='portal-feedback')html=portal
    ?frame('Заявки с сайта','Сначала новые · время московское','<section class="portal-inbox" aria-label="Входящие заявки"></section>')
    :frame('Доступ закрыт','','Обновите рабочую базу.');
  const preserveScroll=drawer.dataset.view===open.type?drawer.querySelector('.drawer-content')?.scrollTop:0;
  disposePortal?.();
  closeChoices();drawer.innerHTML=html;
  applyAccess(drawer,ui.session);
  refreshIntakeClients(drawer.querySelector('.intake-compact')?.closest('form'));
  // Set defaults before restoring an in-progress draft and building the visible choice controls.
  if(open.cashAccount){
    const fields=drawer.querySelector('form')?.elements;
    if(fields?.namedItem('account'))fields.namedItem('account').value=open.cashAccount;
    if(fields?.namedItem('from')&&fields.namedItem('to')){
      fields.namedItem('from').value=open.cashAccount;
      fields.namedItem('to').value=open.cashAccount==='bank'?'cash':'bank';
    }
  }
  updateIntakeWorks(drawer.querySelector('#intake-form,#edit-order-form'));
  drawer.dataset.view=open.type;drafts.restore();
  disposePortal=portal?mountPortal(drawer,o):null;
  if(open.type==='import')previewFile(drawer.querySelector('#catalog-csv'),state.catalog);
  showIntakeDate(drawer.querySelector('.intake-compact input[name=dueAt]'));
  if(open.type==='intake'||open.type==='edit'){
    const footer=drawer.querySelector('.drawer-footer');
    const submit=footer?.querySelector('[type=submit]'),cancel=footer?.querySelector('[data-action=close]');
    if(submit&&cancel)footer.insertBefore(submit,cancel);
    if(open.type==='intake')bindIntakePrint(footer,ui.preferenceKey);
  }
  if(open.type==='intake'||open.type==='edit')refreshIntake(drawer.querySelector('#intake-form,#edit-order-form'));
  if(open.type==='payment')updatePaymentTotals(drawer.querySelector('#order-payment-form'));
  prepareTables(drawer);
  enhanceChoices(drawer);
  if(preserveScroll&&drawer.querySelector('.drawer-content'))drawer.querySelector('.drawer-content').scrollTop=preserveScroll;
  if(['sale-refund','issue','attach','finance-reverse'].includes(open.type)){
    open.reviewRevision=revision;
    refreshConfirmation();
  }
  if(open.type==='sale')mountSaleSuggestions(drawer.querySelector('#sale-form'),()=>state,()=>ui.session,refreshSaleTotals);
  if(open.type==='payroll')refreshPayrollEditor(drawer.querySelector('#payroll-form'));
  if(open.type==='payroll-pay')refreshPayrollPayment(drawer.querySelector('#payroll-payment-form'));
  guard.reset();
}
function mergeWorkspaceChanges(changes){
  const next={...state,...changes.values};
  for(const [key,{upsert,remove}] of Object.entries(changes.collections)){
    const replaced=new Set([...remove,...upsert.map(({row})=>row.id)]);
    const rows=(state[key]||[]).filter(row=>!replaced.has(row.id));
    for(const {index,row} of upsert)rows.splice(index,0,row);
    next[key]=rows;
  }
  return next;
}
// A retry belongs to the same live form, never to a later identical sale or
// repair. Keep its original revision even if the archive finishes loading.
const unconfirmedSaves=new WeakMap();
async function mutate(type,payload,success,form){
  if(busy)return null;
  busy=true;
  const command={type,payload},previous=form&&unconfirmedSaves.get(form);
  const same=previous&&JSON.stringify(previous.command)===JSON.stringify(command);
  const packet=same?previous:{revision,requestId:crypto.randomUUID(),command};
  const body=JSON.stringify(packet);
  const submitters=[...document.querySelectorAll('#drawer button[type=submit]:enabled')];
  // A second edit during the POST would otherwise disappear on success.
  // Readonly keeps original values in FormData for a possible 409.
  const locked=type==='settings.save'?[...root.querySelectorAll('#settings-form :is(input,textarea):not([readonly])')]:[];
  for(const field of locked)field.readOnly=true;
  const settingsSubmit=document.activeElement?.closest?.('#settings-form button[type=submit],#opening-balance-form button[type=submit]');
  if(locked.length)submitters.push(...root.querySelectorAll('#settings-form button[type=submit], [data-use-terms]'));
  else if(settingsSubmit)submitters.push(settingsSubmit);
  for(const button of submitters){button.disabled=true;button.setAttribute('aria-busy','true');}
  try{
    const d=await api({method:'POST',headers:{'Content-Type':'application/json'},body},'&view=changes');
    if(form)unconfirmedSaves.delete(form);
    if(d.revision>=revision){
      state=d.changes?mergeWorkspaceChanges(d.changes):d.state;
      revision=d.revision;
      if(d.state)ui.archiveReady=true;
    }
    render(true,type==='settings.save');
    if(ui.page==='reports')void refreshReport();
    if(ui.page==='overview')void refreshOverview();
    const moved=ui.page==='orders'&&payload?.orderId&&['order.status','order.issue','order.returnUnrepaired'].includes(type)&&
      !filteredOrders(state,ui).some(order=>order.id===payload.orderId);
    if(success)toast(success+(moved?'. Заказ больше не входит в текущий список.':''),false,type==='order.status'?'stage':'');
    return d;
  }catch(error){
    const offline=error instanceof TypeError&&/fetch|network/i.test(error.message);
    if(form){
      if(offline||error.unconfirmed)unconfirmedSaves.set(form,packet);
      else unconfirmedSaves.delete(form);
    }
    if(form&&(offline||error.unconfirmed)){
      error=new Error('Нет подтверждения от сервера. Повторите сохранение в этой форме без изменения данных.');
    }else if(offline){
      error=new Error('Нет связи. Сохранение не подтверждено. '+(type==='finance.opening'?
        'Обновите страницу и проверьте остаток выбранной кассы перед повтором.':
        type==='settings.save'?'Черновик доступен. Проверьте настройки после восстановления связи.':'Проверьте историю заказа перед повтором.'));
    }
    if(open?.reviewRevision!==undefined&&open.reviewRevision!==revision)renderDrawer();
    showMutationError(error,type);return null;
  }finally{
    busy=false;
    for(const field of locked)field.readOnly=false;
    for(const button of submitters){button.disabled=false;button.removeAttribute('aria-busy');}
    refreshConfirmation();
  }
}
const amount=v=>Math.round(Number(String(v||0).replace(',','.'))*100);
function paymentAmounts(form){
  const fields=form.elements;
  const method=fields.namedItem('paymentMethod').value;
  return [
    {account:'cash',amount:['cash','split'].includes(method)?amount(fields.namedItem('cash').value):0},
    {account:'bank',amount:['bank','split'].includes(method)?amount(fields.namedItem('bank').value):0},
  ].filter(line=>line.amount>0);
}
function updatePaymentTotals(form){
  const controls=form?.querySelector('[data-payment-due]');
  if(!controls)return;
  const due=Number(controls.dataset.paymentDue),method=form.elements.namedItem('paymentMethod').value;
  const cash=form.elements.namedItem('cash'),bank=form.elements.namedItem('bank');
  if(!cash.dataset.manual)cash.value=(Math.max(0,due-(method==='split'?amount(bank.value):0))/100)||'';
  if(!bank.dataset.manual)bank.value=(method==='bank'?due/100:0)||'';
  form.querySelector('[data-payment-cash]').hidden=!['cash','split'].includes(method);
  form.querySelector('[data-payment-bank]').hidden=!['bank','split'].includes(method);
  form.querySelector('[data-payment-remainder]').textContent=controls.dataset.unpriced==='true'?'После согласования':rub(due);
}

function issueOrder(id){
  show({type:'issue',id,record:open?.record?.id===id?open.record:undefined});
}

function toggleDeviceEditor(editing){
  open.tab='info';open.editingDevice=editing;
  renderDrawer();
  drawer.querySelector(editing?'#device-edit-device':'[data-action="order-device-edit"]')?.focus();
}

function showMutationError(error,type){
  const box=type==='finance.opening'?root.querySelector('#settings-panel-launch:not([hidden]) #opening-error')
    :dialog.open?dialog.querySelector('.form-error'):[...root.querySelectorAll('.form-error')].find(el=>!el.closest('[hidden]'));
  if(!box){toast(error.message,true);return;}box.textContent=error.message;
  if(type==='finance.opening')box.scrollIntoView({block:'nearest'});
  if(error.code==='price_changed'&&error.latestOffer&&['intake','edit'].includes(open?.type)
    &&updateSelectedIntakeOffer(drawer.querySelector('#intake-form,#edit-order-form'),error.latestOffer)){
    box.textContent='Поставщик обновил закупочную цену. Проверь итог и сохрани заказ ещё раз.';
  }
  if(error.code==='price_changed'&&error.latestOffer&&open?.type==='picker'&&publicResult){
    publicResult={...publicResult,offers:publicResult.offers.map(part=>part.id===error.latestOffer.id?error.latestOffer:part)};
    refreshQuotePrices();
  }
  if(open?.type==='attach'&&error.code==='price_changed'&&error.latestOffer){
    open.latestOffer=error.latestOffer;const message=document.createElement('p');message.textContent=`Было ${rub(open.expectedPriceKopeks)}, сейчас ${rub(error.latestPriceKopeks)}. Итог для клиента сохранён.`;box.append(message);
    const button=document.createElement('button');button.type='button';button.className='btn sm';button.dataset.action='supplier-price-accept';button.textContent='Принять новую закупочную цену';box.append(button);
  }
}
const acceptModel=installDeviceSuggestions(()=>state);
installIntakeLists(drawer,()=>state,()=>ui.session);
const attrs=el=>({id:el.dataset.id,source:el.dataset.source,orderId:el.dataset.order,lineId:el.dataset.line});
function applyPreset(action,id){
  clearTimeout(searchTimer);
  const {cancelled,error,message}=editSelection(ui,state,action,id);
  if(cancelled)return;
  const moving=action.startsWith('move-preset-');
  if(error){ui.presetError=error;ui.showFilters=true;}
  else if(!moving)ui.presetEditor=false;
  render(true);
  if(!error&&message)toast(message);
  const quick=root.querySelector('.order-quick [aria-pressed="true"]');
  const arrow=moving&&(root.querySelector('[data-action="'+action+'"]:enabled')||root.querySelector('.preset-arrows button:enabled'));
  const target=arrow||quick||root.querySelector(error&&ui.presetEditor?'#order-preset-name':action==='reset-order-filter'?'#orders-filter-toggle':'#order-preset');
  (target?.closest('label')?.querySelector('.choice-trigger')||target)?.focus({preventScroll:true});
  if(quick)quick.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!error&&['apply-order-filter','reset-order-filter'].includes(action)){
    const scroller=root.querySelector('.orders-scroll');if(scroller)scroller.scrollTop=0;
  }
}
async function action(el){const a=el.dataset.action,{id,source,orderId,lineId}=attrs(el);if(busy)return;
  if(ui.page==='settings'&&(a==='nav'&&el.dataset.page!=='settings'||a==='finance-section')&&!settingsGuard.allow())return;
  if(['close','order-device-cancel','order'].includes(a)&&dialog.open&&!guard.allow())return;
  if(a==='intake-part-choose'){
    chooseIntakePart(el.closest('form'),id);
  }
  else if(a==='orders-page'){
    ui.orderOffset=Number(el.dataset.offset);
    hideStageMenu();renderRegion('.orders-panel');
    const scroller=root.querySelector('.orders-scroll');if(scroller)scroller.scrollTop=0;
    root.querySelector('.orders-footer button')?.focus({preventScroll:true});
  }
  else if(a==='status-menu')showStageMenu(el);
  else if(a==='choose-status'){
    const status=el.dataset.status,order=state.orders.find(item=>item.id===id);
    hideStageMenu();
    if(status==='issued')issueOrder(id);
    else if(status==='cancelled')show({type:'return',id});
    else if(status==='repair'&&order?.status==='ready'&&order.parts.some(line=>line.status==='consumed'))show({type:'order-reopen',id});
    else await mutate('order.status',{orderId:id,status},'Статус обновлён: '+STATUS[status].label);
  }
  else if(a==='order-filters'){
    ui.showFilters=!ui.showFilters;render(true);
    root.querySelector('.order-quick [aria-pressed=true]')?.scrollIntoView({inline:'nearest',block:'nearest'});
  }
  else if(a==='quick-order-filter')applyPreset('apply-order-filter',el.dataset.presetId);
  else if(a==='move-preset-left'||a==='move-preset-right')applyPreset(a);
  else if(a==='clear-order-search'){
    const field=document.getElementById('main-search');
    ui.lookup=null;ui.q='';ui.orderOffset=0;field.value='';clearTimeout(searchTimer);
    renderRegion('.orders-panel');field.focus();
  }
  else if(a==='edit-order-filter'){
    ui.presetEditor=!ui.presetEditor;ui.presetError='';
    render(true);
    const target=root.querySelector(ui.presetEditor?'#order-preset-name':'[data-action=edit-order-filter]');
    target?.focus({preventScroll:true});
    if(ui.presetEditor)target?.scrollIntoView({block:'nearest'});
  }
  else if(['save-order-filter','update-order-filter','delete-order-filter','reset-order-filter'].includes(a))applyPreset(a);
  else if(a==='move-order-column'){
    const key=el.dataset.columnKey;
    ui.orderColumns=moveOrderColumn(ui.orderColumns,key,Number(el.dataset.step));
    render(true);
    const menu=root.querySelector('.columns-menu');menu.open=true;
    const buttons=[...menu.querySelectorAll('[data-column-key="'+key+'"]:enabled')];
    (buttons.find(b=>b.dataset.step===el.dataset.step)||buttons[0])?.focus();
  }
  else if(a==='reset-order-columns'){
    ui.orderColumns=changeOrderColumns(ui.orderColumns);
    render(true);
    const menu=root.querySelector('.columns-menu');
    if(menu){menu.open=true;menu.querySelector('[data-action="reset-order-columns"]').focus();}
  }
  else if(a==='archive-page'){ui.archiveOffset=Number(el.dataset.offset);await refreshArchive();}
  else if(a==='archive-record'){const d=await apiFetch('/api/migration?id='+encodeURIComponent(id)).then(r=>r.json());if(d.record)show({type:'archive-record',record:d.record});}
  else if(a==='overview-mode'&&ui.page==='overview'){
    if(!['orders','money','sources'].includes(el.dataset.mode))return;
    ui.overviewMode=el.dataset.mode;
    renderRegion('#month-overview');
    const activeChart=root.querySelector('#month-overview [aria-pressed=true]');
    activeChart?.focus({preventScroll:true});
    if(el.id==='shift-week')activeChart?.scrollIntoView({block:'center',inline:'nearest'});
  }
  else if(a==='nav'){
    if(!canPage(ui.session,el.dataset.page))return;
    if(ui.page==='settings'&&el.dataset.page==='settings'){
      const tab=root.querySelector('[data-settings-tab=service]');
      if(tab){
        if(ui.mobile)toggleMobile(false);
        tab.click();tab.focus({preventScroll:true});window.scrollTo(0,0);
        return;
      }
    }
    close();archiveFetch?.abort();reportFetch?.abort();ui={...ui,page:el.dataset.page,q:'',lookup:null,mobile:false};
    if(ui.page==='orders'&&['repair','waiting','ready','due'].includes(el.dataset.orderStatus)){
      clearTimeout(searchTimer);
      const stage=el.dataset.orderStage||'',master=el.dataset.orderMaster||'';
      Object.assign(ui,{status:el.dataset.orderStatus,presetId:'',presetName:'',presetError:'',presetEditor:false,
        master,location:'',stage,overdue:false,showFilters:!!(stage||master),orderOffset:0,selectedOrderId:null,q:''});
    }
    if(el.dataset.reportRange==='month')Object.assign(ui,{reportRange:'month',reportFrom:'',reportTo:'',reportData:null});
    if(el.dataset.reportRange==='current-week'&&ui.overviewData?.week?.length)Object.assign(ui,{reportRange:'custom',reportFrom:ui.overviewData.week[0].day,reportTo:ui.overviewData.week.at(-1).day,reportData:null});
    if(ui.page==='settings')ui.settingsTab='service';
    if(ui.page==='purchases'&&el.dataset.purchaseStatus==='due')ui.purchaseStatus='due';
    if(ui.page==='stock'&&el.hasAttribute('data-stock-all')){ui.stockTab='stock';ui.low=false;ui.stockFamily='';}
    if(ui.page==='finance')ui.financeTab='cash';render();window.scrollTo(0,0);if(ui.page==='archive')await refreshArchive();if(ui.page==='reports')await refreshReport();if(ui.page==='overview')await refreshOverview();}
  else if(a==='cash-select'){
    if(ui.page!=='finance'||!canPage(ui.session,'finance'))return;
    const expanded=root.querySelector('.cash-reconcile')?.open;
    ui.activeCash=el.dataset.account==='bank'?'bank':'cash';
    renderRegion('.cash-workspace');
    const turnover=root.querySelector('.cash-reconcile');
    if(turnover)turnover.open=expanded;
    root.querySelector('.cash-select[aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='cash-opening'){
    if(ui.session?.role!=='owner'||!canPage(ui.session,'settings')||!canPage(ui.session,'finance'))return;
    const account=el.dataset.account;
    if(!['cash','bank'].includes(account)||state.openingBalances?.[account])return;
    Object.assign(ui,{page:'settings',settingsTab:'launch',mobile:false,q:''});
    render();window.scrollTo(0,0);
    const form=root.querySelector('#opening-balance-form'),source=form?.elements.namedItem('account');
    if(source){
      source.value=account;refreshChoice(source);updateOpeningPreview(form);
      form.elements.namedItem('amount').focus();
    }
  }
  else if(a==='ledger-period'){
    const select=root.querySelector('#finance-range');
    if(!select||!canPage(ui.session,'finance')||select.value===el.dataset.range)return;
    const expanded=root.querySelector('#toggle-journal')?.checked;
    select.value=el.dataset.range;
    select.dispatchEvent(new Event('change',{bubbles:true}));
    if(expanded)root.querySelector('#toggle-journal').checked=true;
    document.getElementById(el.id)?.focus({preventScroll:true});
  }
  else if(a==='ledger-retry'){clearLedger();render(true);}
  else if(a==='ledger-wages'||a==='ledger-all'){
    Object.assign(ui,{page:'finance',financeTab:'transactions',financeRange:'all',financeSource:a==='ledger-wages'?'wages':'',
      q:'',financeDirection:'',financeAccount:'',financeCategory:'',financePage:0,mobile:false});
    render();window.scrollTo(0,0);
  }
  else if(a==='finance-section'){close();reportFetch?.abort();archiveFetch?.abort();const tab=el.dataset.tab;ui={...ui,page:tab==='payroll'?'payroll':'finance',financeTab:tab,q:'',mobile:false,financePage:0};render();window.scrollTo(0,0);}
  else if(a==='refresh'){await load();if(open)renderDrawer();if(!loadError)toast('Общая база обновлена');}
  else if(a==='mobile'||a==='mobile-close')toggleMobile(a==='mobile'&&!ui.mobile);
  else if(a==='close')close();
  else if(a==='portal-feedback'&&canManagePortal(ui.session,mode))show({type:'portal-feedback'});
  else if(a==='intake')show({type:'intake'});
  else if(a==='order'||a==='order-edit')show({type:a==='order'?'order':'edit',id,
    tab:open?.id===id?open.tab:undefined,record:open?.record?.id===id?open.record:undefined});
  else if(a==='order-pay')show({type:'payment',id,record:open?.record});
  else if(a==='order-refund')show({type:'refund',id,record:open?.record});
  else if(a==='order-return')show({type:'return',id,record:open?.record});
  else if(a==='issue')issueOrder(id);
  else if(a==='order-next'){
    const status=el.dataset.status;
    if(await mutate('order.status',{orderId:id,status},'Статус обновлён · '+STATUS[status].label))show({type:'order',id});
  }
  else if(a==='check-parts'){
    open.tab='items';
    renderDrawer();
    const row=drawer.querySelector('[data-unreceived]');
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'center'});
  }
  else if(a==='stock-family'&&ui.page==='stock'){
    ui.stockFamily=el.dataset.family;
    render();
    root.querySelector('.stock-group-list [aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='status-filter')selectOrderTab(el);else if(a==='view'){ui.view=el.dataset.view;render();}else if(a==='stock-tab'){ui.stockTab=el.dataset.tab;render();}
  else if(a==='purchase-filter'){
    ui.purchaseStatus=el.dataset.status;
    render();
    root.querySelector('.purchase-toolbar .tab[aria-pressed=true]')?.focus({preventScroll:true});
  }
  else if(a==='order-tab'&&open?.type==='order'&&open.tab!==el.dataset.tab){
    open.tab=el.dataset.tab;
    open.editingDevice=false;
    renderDrawer();
    drawer.querySelector('.order-card-tabs [aria-selected=true]')?.focus({preventScroll:true});
  }
  else if((a==='order-device-edit'||a==='order-device-cancel')&&open?.type==='order')toggleDeviceEditor(a==='order-device-edit');
  else if(a==='order-delete')show({type:'order-delete',id});
  else if(a==='order-reopen')show({type:a,id});
  else if(a==='order-part-reserve'){const d=await mutate('order.reserveRestoredPart',{orderId:id,lineId},'Резерв восстановлен');if(d)show({type:'order',id});}
  else if(a==='order-work'&&open?.type==='order'&&id===open.id){
    const order=state.orders.find(item=>item.id===id)||open.record;
    const toolbar=drawer.querySelector('#order-items .order-items-toolbar');
    if(!order||!toolbar)return;
    const previous=drawer.querySelector('#order-work-form');
    if(!previous||previous.dataset.line!==(lineId||'')){
      const html=orderWorkForm(order,lineId);
      if(!html)return toast('Работа не найдена. Обновите список заказов.',true);
      if(previous&&!guard.allow())return;
      previous?.remove();
      toolbar.insertAdjacentHTML('afterend',html);
      installWorkOffers(drawer.querySelector('#order-work-form'),state,order,mode==='real');
      guard.reset();
    }
    const form=drawer.querySelector('#order-work-form');
    const box=form.getBoundingClientRect();
    if(box.bottom>drawer.querySelector('.order-card-footer').getBoundingClientRect().top||
      box.top<drawer.querySelector('.order-card-head').getBoundingClientRect().bottom)form.scrollIntoView({block:'nearest'});
    if(!matchMedia('(max-width:640px), (pointer:coarse)').matches)form.querySelector('#work-title').focus();
  }
  else if(a==='order-work-cancel'&&guard.allow()){
    const form=el.closest('#order-work-form');
    const trigger=[...drawer.querySelectorAll('[data-action=order-work]')].find(button=>(button.dataset.line||'')===form.dataset.line);
    form.remove();
    guard.reset();
    trigger?.focus();
  }
  else if(a==='order-work-remove'){const d=await mutate('order.workRemove',{orderId:id,lineId},'Работа удалена');if(d)show({type:'order',id});}
  else if(a==='order-part-receive')show({type:a,id,lineId});
  else if(a==='order-restore'){const d=await mutate('order.restore',{orderId:id},'Заказ восстановлен');if(d)show({type:'order',id});}
  else if(a==='file-page'&&ui.page==='parts'){
    ui.filePage=Number(el.dataset.page);
    renderRegion('#catalog-ledger');
    const ledger=root.querySelector('#catalog-ledger');
    if(ledger){
      const scroll=ledger.querySelector('.table-scroll');
      if(scroll)scroll.scrollTop=0;
      ledger.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    }
  }
  else if(a==='catalog-source'){
    const context=open?.type==='picker'?open:ui;
    context.catalogSource=el.dataset.filter;
    refreshQuotePrices();
  }
  else if(a==='picker-reset'){
    const picker=open?.type==='picker',context=picker?open:ui,repeat=!!context.component;
    Object.assign(context,{catalogSource:'',component:'',grade:'',frame:''});
    if(picker){open.q='';renderDrawer();}
    else{ui.detailSearch='';renderRegion('#parts-model');}
    (picker?drawer:root).querySelector('#picker-search')?.focus({preventScroll:true});
    if(repeat){
      const order=picker?state.orders.find(o=>o.id===open.id):null;
      void lookupSuppliers(order?.device||ui.q,order?.id||'');
    }
  }
  else if(a==='supplier-search'||a==='supplier-more'){
    // A refresh after expansion must not silently narrow the request to page one.
    const complete=a==='supplier-more'||publicResult?.expanded||publicResult?.suppliers.some(s=>s.fetchedPages>1);
    await lookupSuppliers(el.dataset.query||ui.q,el.dataset.order||'',{fresh:true,complete});
  }
  else if(a==='supplier-price-accept'){if(open?.latestOffer){const allocation=drawer.querySelector('[name="saleKopeks"]');if(amount(allocation?.value)===open.expectedPriceKopeks)allocation.value=open.latestOffer.price/100;open.expectedPriceKopeks=open.latestOffer.price;open.part=open.latestOffer;open.latestOffer=null;
    const sourceLabel=drawer.querySelector('[data-supplier-price]');if(sourceLabel)sourceLabel.textContent=supplierPriceInfo(open.part);
    updateSplit();drawer.querySelector('.form-error').textContent='Новая закупочная цена принята. Проверьте стоимость ремонта и сохраните.';}}
  else if(a==='live-part-select')show({type:'attach',id,source:'supplier',orderId,query:el.dataset.query,supplierId:el.dataset.supplier});
  else if(a==='quote-model'&&ui.page==='parts'){
    const input=root.querySelector('#main-search');
    input.value=el.dataset.model;
    acceptModel(input);
  }
  else if(a==='quote-select'||a==='quote-separate'){
    const quote={repairKopeks:Number(el.dataset.total),partKopeks:Number(el.dataset.partPrice),manualLaborKopeks:ui.quoteLaborKopeks};
    if(open?.type==='picker'&&orderId&&open.id===orderId){
      const workLineId=el.dataset.workLine;
      if(workLineId==='separate'&&!window.confirm('Добавить отдельную услугу с этой деталью? Уже согласованная работа останется в заказе. Новый итог '+rub(quote.repairKopeks)+'.'))return;
      const result=await mutate('order.addPart',{orderId,partId:id,source,query:el.dataset.query,supplierId:el.dataset.supplier,
        serviceId:el.dataset.service,component:el.dataset.component,workLineId,repairTotalKopeks:quote.repairKopeks,saleKopeks:quote.partKopeks,expectedPriceKopeks:quote.partKopeks},'Запчасть добавлена. Заказ в работе.');
      if(result)show({type:'order',id:orderId});
    }else show({type:'attach',id,source,orderId,query:el.dataset.query,supplierId:el.dataset.supplier,quote});
  }
  else if(a==='sale-new'&&canPage(ui.session,'sales'))show({type:'sale'});
  else if(a==='sale-detail')show({type:'sale-detail',id});
  else if(a==='sale-refund')show({type:'sale-refund',id});
  else if(a==='sale-line-add'||a==='sale-line-remove'){const draft=readSaleDraft(drawer.querySelector('#sale-form'));if(a==='sale-line-remove')draft.lines.splice(Number(el.dataset.index),1);else{const kind=el.dataset.kind;draft.lines.push({kind:kind==='assembly'?'service':kind,quantity:'1',price:kind==='glass'?'500':kind==='assembly'?'1500':'',name:kind==='assembly'?'Разбор и сбор':'',stockId:''});}open.draft=draft;renderDrawer();}
  else if(a==='sale-print'){const sale=(state.sales||[]).find(x=>x.id===id);if(sale)printHtml(saleReceipt(state,sale,mode));}
  else if(a==='order-payroll')show({type:'payroll',id});
  else if(a==='payroll-pay')show({type:'payroll-pay',employee:el.dataset.employee||'',period:payrollRange(ui),query:ui.q});
  else if(a.startsWith('payroll-')&&payrollAction(el,ui))render(true);
  else if(a==='payroll-add-line'){const draft=readPayrollDraft(drawer.querySelector('#payroll-form'));if(draft.length>=30){toast('Можно добавить до 30 работ.',true);return;}draft.push({id:'',employee:'',workName:'',method:'percent',rate:'',baseKopeks:'',amountKopeks:''});open.draft=draft;renderDrawer();}
  else if(a==='payroll-remove-line'){const draft=readPayrollDraft(drawer.querySelector('#payroll-form'));draft.splice(Number(el.dataset.index),1);open.draft=draft;renderDrawer();}
  else if(a==='order-stock-receipt')show({type:a,id});
  else if(a==='order-parts'){const order=state.orders.find(item=>item.id===id);show({type:'picker',id,q:'',component:orderPartComponent(order)});}else if(a==='show-suppliers'){open.showSuppliers=true;renderDrawer();}else if(a==='part-select')show({type:'attach',id,source,orderId:''});else if(a==='attach-form')show({type:'attach',id,source,orderId});
  else if(a==='remove-part'){const d=await mutate('order.removePart',{orderId:id,lineId},'Деталь удалена из заказа');if(d)show({type:'order',id});}
  else if(a==='stock-intake')show({type:'stock-intake'});else if(a==='stock-detail')show({type:'stock',id});else if(a==='stock-writeoff')show({type:'writeoff',id});
  else if(a==='purchase-checkout')show({type:'procurement',id});
  else if(a==='purchase-detail')show({type:a,id});
  else if(a==='procurement-refresh')await refreshProcurement(id);
  else if(a==='procurement-operator-copy'){const b=state.purchases.find(x=>x.id===id);await navigator.clipboard.writeText(b.lines.map(l=>l.name+' — '+l.quantity+' шт.').join('\n'));toast('Список для оператора скопирован.');}
  else if(['purchase-confirm','purchase-receive','purchase-pay'].includes(a))show({type:a,id});
  else if(a==='purchase-copy'){const b=state.purchases.find(b=>b.id===id);csvDownload(`Remobile-закупка-З${b.number}.csv`,[['Поставщик','Артикул','Наименование','Количество','Закупка, ₽'],...b.lines.map(l=>[b.supplier,l.sku,l.name,l.quantity,l.unitCost/100])]);toast('Список закупки скачан. Поставщику не отправлен.');}
  else if(a==='finance-page'){ui.financePage=Number(el.dataset.page);renderRegion('#transaction-list');}
  else if(a==='report-detail'&&canPage(ui.session,ui.page==='finance'?'finance':'reports')){
    const {metric,month,scope,day,channel}=el.dataset;
    show({type:'report-detail',metric,month,scope,day,channel,page:0});
  }
  else if(a==='report-page'&&open?.type==='report-detail'){
    open.page=Number(el.dataset.page);renderDrawer();
    drawer.querySelector('.drawer-content').scrollTop=0;
    drawer.querySelector('.report-link,[data-action=report-page]')?.focus({preventScroll:true});
  }
  else if(a==='transaction-detail'||a==='finance-reverse'){
    if(ui.page!=='finance'||!canPage(ui.session,'finance'))return;
    show({type:a,id,legacy:a==='transaction-detail'&&el.dataset.source==='legacy'});
    if(a==='finance-reverse')drawer.querySelector('[name=reason]')?.focus({preventScroll:true});
  }
  else if(a.startsWith('finance-'))show({type:a,cashAccount:el.dataset.account==='bank'?'bank':'cash'});else if(a==='catalog-import')show({type:'import'});else if(a==='catalog-template'){download('remobile-price-template.csv','\uFEFFsupplier;sku;name;model;quality;price;stock;updated_at;price_scope\r\n','text/csv;charset=utf-8');}
  else if(a==='client')show({type:'client',key:el.dataset.key});else if(a==='activity')show({type:'activity'});else if(a==='help')show({type:'help'});
  else if(a==='download-backup'){
    el.disabled=true;
    try{
      const response=await apiFetch('/api/backup?mode='+mode);
      if(!response.ok||!response.headers.get('content-type')?.startsWith('application/json'))throw new Error();
      const name=response.headers.get('content-disposition')?.match(/filename="([\w.-]+\.json)"/i)?.[1];
      download(name||'Remobile-'+mode+'-'+today()+'.json',await response.blob());
    }catch{toast('Не удалось скачать копию. Проверьте подключение и права доступа.',true);}
    finally{el.disabled=false;}
  }
  else if(a==='backup'){download(`Remobile-${mode}-${today()}.json`,JSON.stringify({exportedAt:new Date().toISOString(),mode,revision,state},null,2));toast('Выгрузка текущей базы скачана');}
  else if(a==='export-orders')csvDownload('Remobile-заказы.csv',[['Заказ','Дата','Клиент','Телефон','Устройство','Неисправность','Статус','Мастер','Сумма, ₽','Оплачено, ₽'],...filteredOrders(state,ui).map(o=>[o.number,o.createdAt,o.customer,o.phone,o.device,o.fault,STATUS[o.status].label,o.master,total(o)/100,paid(state,o.id)/100])]);
  else if(a==='export-stock')csvDownload('Remobile-склад.csv',[['Артикул','Деталь','Модель','Остаток','Доступно','Закупка, ₽','Расположение'],...state.stock.map(p=>[p.sku,p.name,p.model,p.quantity,available(state,p),p.unitCost/100,p.location])]);
  else if(a==='export-finance'){
    if(loadError||ui.ledgerLoading||ui.ledgerError||needsLedger()&&!ui.ledger){
      toast('Для полной выгрузки обновите базу и дождитесь загрузки истории.',true);return;
    }
    csvDownload('Remobile-финансы.csv',[['Дата','Назначение','Статья','Касса','Направление','Сумма, ₽','Источник','Документ','Получатель'],
      ...focusedTransactions(state,ui).map(t=>[t.at,t.description,t.category,t.legacy?accountLabel(t):t.account,t.direction,t.amount/100,
        t.legacy?'Лайвсклад':'Remobile',t.document||'',t.recipient||''])]);
  }
  else if(a==='export-report'&&ui.reportData)csvDownload('Remobile-статистика.csv',reportCsv(ui.reportData));
  else if(a==='print'||a==='print-preview'){
    const menu=el.closest('.order-doc-menu');
    if(!menu||open?.type!=='order'||open.id!==id)return;
    const control=menu.querySelector('summary');
    menu.open=false;
    control.focus({preventScroll:true});
    if(control.getAttribute('aria-busy')==='true')return;
    await prepareOrderPrint(id,el.dataset.kind||'intake',a==='print');
  }
  else if(a==='print-execute'&&open?.type==='print-preview'&&!open.loading&&!open.blocked){
    if(!previewStillCurrent(open))return renderDrawer();
    printDocument(state,state.orders.find(o=>o.id===open.id),open.kind,mode,open.documents,open.options);
  }
}
document.addEventListener('click',event=>{const el=event.target.closest('[data-action]');if(!el)return;event.preventDefault();void action(el).catch(err=>toast(err.message,true));});
// Native disclosures do not close themselves when clicking away or tabbing
// out. Keep the newly focused field or action clear of the upward menu.
function dismissOrderMenu(event){
  for(const menu of drawer.querySelectorAll('.order-footer-actions details[open],.intake-print[open]')){
    if(!menu.contains(event.target))menu.open=false;
  }
}
drawer.addEventListener('pointerdown',dismissOrderMenu);
drawer.addEventListener('focusin',dismissOrderMenu);
function toggleMobile(visible){
  const shell=root.querySelector('.app-shell');
  if(!shell)return;
  ui.mobile=visible;
  syncLayout(shell,ui);
  const focus=visible?shell.querySelector('nav [aria-current]')||shell.querySelector('.desk-brand'):shell.querySelector('.desk-mobile-menu');
  focus?.focus({preventScroll:true});
}
window.matchMedia('(max-width: 800px), (max-width: 1100px) and (max-height: 620px)').addEventListener('change',()=>{
  if(ui.mobile)toggleMobile(false);
});
document.addEventListener('keydown',event=>{
  const day=event.target.closest?.('.shift-day');
  if(day&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
    const list=day.parentElement;
    const next=event.key==='Home'?list.querySelector('.shift-day'):event.key==='End'?list.lastElementChild:
      event.key==='ArrowRight'?day.nextElementSibling:day.previousElementSibling;
    event.preventDefault();
    if(next?.matches('.shift-day'))next.focus({preventScroll:true});
    return;
  }
  if(ui.mobile&&!dialog.open&&event.key==='Escape'){event.preventDefault();toggleMobile(false);return;}
  const disclosure=event.target.closest?.('.columns-menu[open],.desk-compact-finance[open],.order-footer-actions details[open],.intake-print[open],.order-add-menu[open]');
  if(event.key==='Escape'&&disclosure){event.preventDefault();disclosure.open=false;disclosure.querySelector('summary').focus();return;}
  const current=event.target.closest?.('button[role="tab"]');
  if(!current||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const list=current.closest('[role="tablist"]');
  if(!list)return;
  const tabs=[...list.querySelectorAll('button[role="tab"]')];
  const selector=list.dataset.orderTabs!==undefined?'.orders-tabs':'.order-card-tabs';
  const index=event.key==='Home'?0:event.key==='End'?tabs.length-1:
    (tabs.indexOf(current)+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  event.preventDefault();
  tabs[index].click();
  document.querySelector(selector)?.querySelectorAll('button[role="tab"]')[index]?.focus();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!stagePopover.hidden){event.preventDefault();hideStageMenu(true);return;}if(!stagePopover.hidden&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const items=[...stagePopover.querySelectorAll('button:not(:disabled)')],current=items.indexOf(document.activeElement);const index=event.key==='Home'?0:event.key==='End'?items.length-1:(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;items[index]?.focus();return;}if(event.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!dialog.open){event.preventDefault();document.getElementById('main-search')?.focus();}if(event.key==='Enter'&&document.activeElement.matches('tr[data-action],article[data-action]')){event.preventDefault();void action(document.activeElement);}});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('#status-popover,[data-action="status-menu"]'))hideStageMenu();});
document.addEventListener('scroll',event=>{if(event.target!==stagePopover)hideStageMenu();},true);window.addEventListener('resize',()=>{hideStageMenu();const finance=root.querySelector('.desk-compact-finance[open]');if(finance)finance.open=false;});
dialog.addEventListener('cancel',event=>{
  event.preventDefault();
  if(!busy&&guard.allow())close();
});
dialog.addEventListener('click',event=>{
  if(event.target===dialog&&!busy&&event.clientX<dialog.getBoundingClientRect().left&&guard.allow())close();
});
let searchTimer,intakeTimer;
setupSuggestions(root,()=>state,()=>ui,lookup=>{
  clearTimeout(searchTimer);
  Object.assign(ui,{lookup,q:lookup.label,orderOffset:0});
  renderRegion('.orders-panel');
  const scroller=root.querySelector('.orders-scroll');if(scroller)scroller.scrollTop=0;
},filteredOrders);
document.addEventListener('input',event=>{const target=event.target;if(target.form?.id==='order-payment-form'&&['cash','bank'].includes(target.name)){target.dataset.manual='1';updatePaymentTotals(target.form);}if(['intake-form','edit-order-form'].includes(target.form?.id)){
  if(['device','brand'].includes(target.name)){
    const work=target.form.elements.namedItem('serviceId'),previous=work.value;
    updateIntakeWorks(target.form,previous);
    if(work.value!==previous){
      refreshChoice(work);
      work.dispatchEvent(new Event('change',{bubbles:true}));
    }
    clearTimeout(intakeTimer);intakeTimer=setTimeout(()=>refreshIntake(target.form),100);
  }
  if(target.name==='repairTotalKopeks'){
    target.dataset.manual='true';
    refreshIntake(target.form);
  }
  if(target.name==='deposit')target.form.querySelector('[data-deposit-account]').hidden=!amount(target.value);
}if(target.closest('#payroll-form'))refreshPayrollEditor(target.closest('form'));if(target.closest('#payroll-payment-form'))refreshPayrollPayment(target.closest('form'));if(target.id==='order-preset-name'){ui.presetName=target.value;return;}if(target.id==='main-search'){ui.lookup=null;ui.q=target.value;ui.orderOffset=0;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(ui.page==='orders')renderRegion('.orders-panel');else if(ui.page==='finance'){ui.financePage=0;renderRegion('#transaction-list');}else if(ui.page==='archive'){ui.archiveOffset=0;void refreshArchive();}else if(ui.page==='parts')renderRegion('#parts-model');else render(true);},100);}});
document.addEventListener('change',async event=>{const target=event.target;if(['intake-form','edit-order-form'].includes(target.form?.id)&&target.name==='deviceType'){
  const work=target.form.elements.namedItem('serviceId'),previous=work.value;
  updateIntakeWorks(target.form,previous);
  refreshChoice(work);
}
if(target.hasAttribute('data-file-picker')){
  const name=target.closest('.file-picker').querySelector('.file-name');
  name.textContent=target.files?.[0]?.name||'Файл не выбран';
}
if(target.id==='order-preset'){applyPreset('apply-order-filter',target.value);return;}
if(target.id==='order-stage-filter'||target.id==='order-overdue'){
  if(target.id==='order-overdue')ui.overdue=target.checked;else ui.stage=target.value;
  if(target.id==='order-stage-filter')ui.status='all';
  ui.orderOffset=0;render(true);
  const control=document.getElementById(target.id);
  (control.closest('label').querySelector('.choice-trigger')||control).focus({preventScroll:true});
  return;
}
if(payrollChange(target,ui)){render(true);return;}
if(applyColumnControl(target,ui)){renderRegion('.orders-panel');return;}
if(target.id==='order-card-master'){
  const id=target.dataset.id,order=state.orders.find(item=>item.id===id)||open?.record;
  if(!order||target.value===(order.master||'Не назначен'))return;
  const result=await mutate('order.edit',{orderId:id,master:target.value},'Мастер изменён');
  if(result)show({type:'order',id});
  else{target.value=order.master||'Не назначен';refreshChoice(target);}
  return;
}
if(['intake-form','edit-order-form'].includes(target.form?.id)&&['serviceId','deviceType'].includes(target.name))refreshIntake(target.form);
if(target.form?.id==='order-payment-form'&&target.name==='paymentMethod'){
  for(const name of ['cash','bank'])delete target.form.elements.namedItem(name).dataset.manual;
  updatePaymentTotals(target.form);
}if(target.closest('#payroll-form'))refreshPayrollEditor(target.closest('form'));if(target.id==='payroll-payment-employee'){open.employee=target.value;renderDrawer();}if(target.id==='migration-bundle'&&target.files?.[0]){try{await importBundle(target.files[0],mode,toast);await load();await refreshArchive();}catch(e){toast(e.message,true);}}if(target.id==='archive-kind'){ui.archiveKind=target.value;ui.archiveOffset=0;await refreshArchive();}if(target.name==='orderId'&&open?.type==='attach')updateSplit(true);if(target.id==='location-filter'){ui.location=target.value;ui.orderOffset=0;render();}if(target.id==='master-filter'){ui.master=target.value;ui.orderOffset=0;render();}if(target.id==='stock-family'&&ui.page==='stock'){
  ui.stockFamily=target.value;render();
  root.querySelector('.stock-type-field .choice-trigger')?.focus({preventScroll:true});
}if(target.id==='low-filter'){ui.low=target.checked;render();}if(target.id==='supplier-filter'){ui.supplier=target.value;render();}if(/^finance-(range|from|to|direction|account|category|source)$/.test(target.id)){const key=target.id.slice(8);ui['finance'+key[0].toUpperCase()+key.slice(1)]=target.value;ui.financePage=0;if(['direction','account','category','source'].includes(key))renderRegion('#transaction-list');else render(true);}if(/^report-(range|from|to)$/.test(target.id)){const key=target.id.slice(7);ui['report'+key[0].toUpperCase()+key.slice(1)]=target.value;if(key==='range')render(true);await refreshReport();}if(target.id==='status-select'&&target.value){const id=target.dataset.id;if(target.value==='cancelled'){show({type:'return',id});return;}if(target.value==='issued'){issueOrder(id);return;}const d=await mutate('order.status',{orderId:id,status:target.value},'Статус заказа обновлён');if(d)show({type:'order',id});else target.value='';}if(target.id==='catalog-file')await readPriceFile(target,state.catalog);});
document.addEventListener('submit',event=>{event.preventDefault();void submit(event.target).catch(err=>toast(err.message,true));});
async function submit(form){
  if(busy)return;
  if(open?.reviewRevision!==undefined&&open.reviewRevision!==revision){
    renderDrawer();
    showMutationError(new Error('Данные изменились. Проверьте сумму и подтвердите действие заново.'));
    return;
  }
  if(['intake-form','edit-order-form'].includes(form.id)){
    if(!intakeReady(form))return;
    refreshIntake(form);
  }
  const d=Object.fromEntries(new FormData(form).entries());let result=null;const id=open?.id;
  if(['intake-form','edit-order-form'].includes(form.id))normalizeIntakeWork(d);
  if(form.id==='sale-form'){
    if(!canPage(ui.session,'sales'))return;
    checkSaleStock(form,state,ui.session);
    if(!form.reportValidity())return;
    result=await mutate('sale.create',salePayload(form),'Продажа проведена, склад и касса обновлены',form);
    if(result)show({type:'sale-detail',id:result.resultId});
  }
  else if(form.id==='order-issue-form'){
    const payload=refreshConfirmation();
    if(!payload)return;
    result=await mutate('order.issue',payload,'Устройство выдано',form);
    if(result){
      show({type:'order',id});
      await prepareOrderPrint(id,'warranty',true);
    }
  }
  else if(form.id==='sale-refund-form'){
    const payload=refreshConfirmation();
    if(!payload)return;
    result=await mutate('sale.refund',payload,'Возврат учтён',form);
    if(result)show({type:'sale-detail',id});
  }
  else if(form.id==='intake-form'){
    const {device,brand,model}=deviceInputValues(d.brand,d.device,d.deviceType);
    const copies=intakeCopies(drawer);
    const order={...d,device,brand,deviceModel:model,condition:d.appearance,pricingMode:'included',repairTotalKopeks:d.repairTotalKopeks===''?undefined:amount(d.repairTotalKopeks),laborKopeks:0,deposit:amount(d.deposit),urgent:d.urgent==='on'};
    const selection=selectedIntakePart(form);
    if(selection){
      selection.serviceId=d.serviceId;selection.repairTotalKopeks=order.repairTotalKopeks;
      result=await mutate('order.intakeWithPart',{order,selection},'Устройство принято. Заказ в работе.',form);
    }else result=await mutate('order.create',order,'Устройство принято',form);
    if(result){
      show({type:'order',id:result.resultId});
      if(copies)await prepareOrderPrint(result.resultId,'intake',true,copies);
    }
  }
  else if(form.id==='edit-order-form'){
    const previous=state.orders.find(item=>item.id===id)||open.record;
    const {device,brand,model}=deviceInputValues(d.brand,d.device,d.deviceType);
    const price=d.repairTotalKopeks!==undefined&&d.repairTotalKopeks!==''?amount(d.repairTotalKopeks):undefined;
    const repairTotalKopeks=price===total(previous)&&previous.priceConfirmed!==false?undefined:price;
    const order={...d,device,brand,deviceModel:model,condition:d.appearance,orderId:id,repairTotalKopeks,urgent:d.urgent==='on'};
    const choice=selectedIntakePart(form),selection=choice?{...choice,serviceId:d.serviceId,repairTotalKopeks:price}:null;
    result=await mutate(selection?'order.editWithPart':'order.edit',selection?{order,selection}:order,selection?'Запчасть добавлена. Заказ в работе.':'Данные ремонта сохранены');
    if(result)show({type:'order',id,tab:open.tab});
  }
  else if(form.id==='order-device-form'&&open?.type==='order'){
    const changed={};
    for(const name of ['deviceType','serial','color','advertisingSource','appearance','fault']){
      const field=form.elements.namedItem(name);
      const initial=name==='deviceType'?[...field.options].find(option=>option.defaultSelected)?.value:field.defaultValue;
      if(d[name]!==initial)changed[name]=d[name];
    }
    if(Object.hasOwn(changed,'appearance'))changed.condition=changed.appearance;
    if(['brand','device'].some(name=>d[name]!==form.elements.namedItem(name).defaultValue)){
      const {device,brand,model}=deviceInputValues(d.brand,d.device,d.deviceType);
      Object.assign(changed,{device,brand,deviceModel:model});
    }
    if(!Object.keys(changed).length||await mutate('order.edit',{orderId:id,...changed},'Данные устройства сохранены')){
      toggleDeviceEditor(false);
    }
  }
  else if(form.id==='order-delete-form'){result=await mutate('order.delete',{orderId:id},'Заказ перемещён в удалённые');if(result)close();}
  else if(form.id==='order-reopen-form'){
    result=await mutate('order.reopen',{orderId:id,rollbackStock:d.stock==='reserve'},'Заказ возвращён в работу');if(result)show({type:'order',id});
  }
  else if(form.id==='order-work-form'){
    if(busy||form.inert||!form.isConnected)return;
    const component=submittedComponent(form);
    form.inert=true;
    try{
      const field=form.elements.namedItem('price');
      const siteTariff=field.hasAttribute('data-edited')?false:field.hasAttribute('data-manual')?undefined:true;
      result=await mutate('order.workSave',{...d,orderId:id,lineId:form.dataset.line||undefined,siteTariff,price:amount(d.price),quantity:Number(d.quantity)},'Работа сохранена');
    }finally{form.inert=false;}
    if(result)show(component?{type:'picker',id,q:'',component}:{type:'order',id});
  }
  else if(form.id==='order-part-receive-form'){result=await mutate('order.receiveSelectedPart',{orderId:id,lineId:open.lineId,unitCost:amount(d.unitCost)},'Деталь получена и добавлена на склад.');if(result)show({type:'order',id});}
  else if(form.id==='payroll-form'){result=await mutate('order.payroll',{orderId:id,...payrollPayload(form)},'Работы и начисления сохранены');if(result)show({type:'order',id});}
  else if(form.id==='payroll-payment-form'){result=await mutate('payroll.pay',payrollPaymentPayload(form),'Выплата зарплаты учтена');if(result)close();}
  else if(form.id==='order-payment-form'){
    const cancel=open.type==='return',refund=open.type==='refund'||cancel;
    const payload=refund?{orderId:id,amount:amount(d.amount),account:d.account}:{orderId:id,payments:paymentAmounts(form)};
    result=await mutate(cancel?'order.returnUnrepaired':refund?'order.refund':'order.payment',payload,cancel?'Устройство возвращено без ремонта':refund?'Возврат проведён':'Оплата сохранена в кассе',form);
    if(result)show({type:'order',id});
    if(result&&cancel)await prepareOrderPrint(id,'refusal',true);
  }
  else if(form.id==='note-form'){result=await mutate('order.note',{orderId:form.dataset.id,text:d.text},'Комментарий сохранён');if(result){drafts.saved(form.dataset.id,d.text);show({type:'order',id:form.dataset.id});}}
  else if(form.id==='order-stock-receipt-form'){result=await mutate('order.receivePart',{orderId:id,stock:stockReceiptPayload(d,amount),serviceId:d.serviceId,repairTotalKopeks:d.repairTotalKopeks===''?undefined:amount(d.repairTotalKopeks)},'Запчасть оприходована и зарезервирована');if(result)show({type:'order',id});}
  else if(form.id==='attach-form'){
    if(!updateSplit())return;
    result=await mutate('order.addPart',{orderId:d.orderId,source:open.source,supplierId:open.supplierId,query:open.query,
      expectedPriceKopeks:open.expectedPriceKopeks??amount(d.saleKopeks),partId:id,serviceId:d.serviceId,
      workLineId:d.workLineId,repairTotalKopeks:amount(d.repairTotalKopeks),saleKopeks:amount(d.saleKopeks)},
      open.source==='stock'?'Работа заполнена, деталь зарезервирована':'Работа заполнена, деталь добавлена в общую корзину');
    if(result)show({type:'order',id:d.orderId});
  }
  else if(form.id==='stock-intake-form'){result=await mutate('stock.receive',{...d,quantity:Number(d.quantity),minStock:Number(d.minStock),unitCost:amount(d.unitCost),saleKopeks:amount(d.saleKopeks),payNow:d.payNow==='on'},'Поступление проведено');if(result)close();}
  else if(form.id==='writeoff-form'){result=await mutate('stock.writeoff',{stockId:id,quantity:Number(d.quantity),reason:d.reason},'Списание проведено');if(result)show({type:'stock',id});}
  else if(form.id==='purchase-confirm-form'){result=await mutate('purchase.confirm',{purchaseId:id,...d},'Ручное подтверждение закупки сохранено');if(result)close();}
  else if(form.id==='purchase-receive-form'){const b=state.purchases.find(b=>b.id===id);const lines=b.lines.filter(l=>l.received<l.quantity).map(l=>({id:l.id,quantity:Number(d['qty-'+l.id]),unitCost:amount(d['cost-'+l.id])}));result=await mutate('purchase.receive',{purchaseId:id,lines},'Поступление учтено. Детали зарезервированы под ремонты.');if(result)close();}
  else if(form.id==='purchase-pay-form'){result=await mutate('purchase.pay',{purchaseId:id,amount:amount(d.amount),account:d.account},'Оплата поставщику учтена');if(result)close();}
  else if(form.id==='finance-reverse-form'){result=await mutate('finance.reverse',{transactionId:id,reason:d.reason},'Операция отменена. Сторно сохранено в журнале.');if(result)close();}
  else if(form.id==='opening-balance-form'){
    const payload=openingPayload(form);
    if(payload)await mutate('finance.opening',payload,'Остаток кассы сверён');
  }
  else if(['finance-expense-form','finance-contribution-form','finance-transfer-form'].includes(form.id)){const kind=form.id.replace('-form','').replace('finance-','finance.');result=await mutate(kind,{...d,amount:amount(d.amount)},'Финансовая операция сохранена');if(result)close();}
  else if(form.id==='catalog-import-form'){
    if(!previewFile(form.querySelector('#catalog-csv'),state.catalog))return;
    result=await mutate('catalog.import',{csv:d.csv},'Прайс проверен и загружен');
    if(result){ui.q='';ui.fileQuery='';ui.filePage=0;close();render();const prices=root.querySelector('#catalog-ledger')?.closest('details');if(prices)prices.open=true;}
  }
  else if(form.id==='settings-form'&&settingsGuard.canSave())await mutate('settings.save',{...d,defaultLabor:amount(d.defaultLabor)},'Настройки сохранены');
}
for(const event of ['input','change'])root.addEventListener(event,({target})=>{
  if(target.form?.id==='opening-balance-form'&&['account','amount'].includes(target.name))updateOpeningPreview(target.form);
});
installTransfer({mode:()=>mode,refresh:load,toast});
void load();

function updateSplit(orderChanged=false){return refreshAttachment(drawer,state,open,amount,orderChanged);}
async function refreshArchive(){
  archiveFetch?.abort();
  if(mode!=='real'){ui.archive={total:0,records:[]};renderRegion('#archive-results');return;}
  const controller=new AbortController();archiveFetch=controller;
  try{
    const result=await fetchArchive(ui.archiveKind||'transactions',ui.archiveOffset||0,ui.q,controller.signal);
    if(controller.signal.aborted||ui.page!=='archive')return;
    ui.archive=result;renderRegion('#archive-results');
  }catch(err){if(!controller.signal.aborted)toast(err.message,true);}
}
async function refreshOverview(){
  reportFetch?.abort();
  const controller=new AbortController();reportFetch=controller;
  ui.overviewLoading=true;ui.overviewError='';renderRegion('#month-overview');
  try{
    const res=await apiFetch('/api/reports?'+new URLSearchParams({mode,period:'month',daily:'1'}),{cache:'no-store',signal:controller.signal});
    if(!res.ok)throw new Error('Не удалось обновить статистику.');
    const data=await res.json();
    if(controller.signal.aborted||ui.page!=='overview')return;
    ui.overviewData=data;
  }catch(error){if(controller.signal.aborted)return;ui.overviewError=error.message;}
  if(controller.signal.aborted||ui.page!=='overview')return;
  ui.overviewLoading=false;
  renderRegion('#month-overview');
  renderRegion('#shift-week');
}
async function refreshReport(){
  reportFetch?.abort();
  const pending=periodFor(ui.reportRange,ui.reportFrom,ui.reportTo);
  if(!pending.valid){ui.reportLoading=false;ui.reportError='Укажите обе даты в правильном порядке.';ui.reportData=null;renderRegion('#report-results');root.querySelector('[data-action="export-report"]')?.setAttribute('disabled','');return;}
  const controller=new AbortController();reportFetch=controller;
  ui.reportLoading=true;ui.reportError='';renderRegion('#report-results');
  root.querySelector('[data-action="export-report"]')?.setAttribute('disabled','');
  try{
    const q=new URLSearchParams({mode,period:ui.reportRange,from:pending.from,to:pending.to});
    const res=await apiFetch('/api/reports?'+q,{cache:'no-store',signal:controller.signal});
    const data=await res.json();if(!res.ok)throw new Error(data.error||'Не удалось собрать отчёт.');
    if(controller.signal.aborted||ui.page!=='reports')return;
    ui.reportData=data;
  }catch(err){if(controller.signal.aborted)return;ui.reportError=err.message;ui.reportData=null;}
  if(controller.signal.aborted||ui.page!=='reports')return;
  ui.reportLoading=false;renderRegion('#report-results');
  if(ui.reportData)root.querySelector('[data-action="export-report"]')?.removeAttribute('disabled');
}

function refreshPickerUI(){const field=document.activeElement,id=field?.id,position=field?.selectionStart;renderDrawer();const next=id?document.getElementById(id):null;if(next){next.focus();if(typeof position==='number'&&next.type!=='number')try{next.setSelectionRange(position,position);}catch{}}}
function refreshQuotePrices(){
  const picker=open?.type==='picker';
  if(!picker&&(ui.page!=='parts'||dialog.open))return;
  const view=picker?drawer:root,target=view.querySelector('#repair-results');
  if(!target)return;
  const order=picker?state.orders.find(o=>o.id===open.id):null;
  const context=picker?open:ui;
  const position=stableScroll(target.querySelector('.quotes-scroll'));
  const focus=target.contains(document.activeElement)?document.activeElement:null;
  const next=updateCatalogResults(target,modelCatalog(state,order?.device||ui.q,picker?open.q||'':ui.detailSearch||'',{
    ...context,order,publicResult,publicLoading,publicError,resultsOnly:true,
  }));
  applyAccess(next,ui.session);
  if(next)prepareTables(next);
  if(target.dataset.catalog===next?.dataset.catalog)applyScroll(next?.querySelector('.quotes-scroll'),position);
  if(focus){
    if(focus.id==='picker-source'){next?.querySelector('#picker-source')?.focus({preventScroll:true});return;}
    const same=[...(next?.querySelectorAll('button,a')||[])].find(el=>
      el.dataset.id===focus.dataset.id&&el.dataset.action===focus.dataset.action&&el.textContent===focus.textContent);
    same?.focus({preventScroll:true});
  }
}
async function lookupSuppliers(query,orderId='',{fresh=false,complete=false}={}){
  if(mode!=='real')return;
  try{query=canonicalDevice(query);}catch{return;}
  if(!query||(!query.includes(' ')&&!/\d|dualsense|dualshock|macbook/i.test(query)))return;
  const picker=open?.type==='picker'&&open.id===orderId,context=picker?open:ui;
  const component=context.component||'';
  const request=++supplierRequest;
  supplierController?.abort();
  const controller=new AbortController();supplierController=controller;
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(complete?35000:17000)]);
  const suppliers=[['smart48','Smart48'],['liberti','Liberty Parts']];
  const results=[];
  publicResult=ui.publicResult={offers:[],suppliers:[],expanded:!!complete};
  publicLoading=ui.publicLoading=true;publicError=ui.publicError='';
  refreshQuotePrices();
  await Promise.all(suppliers.map(async ([id,label])=>{
    try{
      const params=new URLSearchParams({q:query,supplier:id,component,preview:complete?'0':'1',fresh:fresh?'1':'0'});
      const res=await apiFetch('/api/suppliers?'+params,{cache:'no-store',signal});
      if(!res.ok)throw Error('Поставщик недоступен');
      results.push(await res.json());
    }catch{
      if(controller.signal.aborted)return;
      results.push({offers:[],suppliers:[{supplierId:id,supplier:label,status:'error'}]});
    }
    if(request!==supplierRequest||controller.signal.aborted)return;
    publicResult=ui.publicResult={offers:results.flatMap(result=>result.offers),suppliers:results.flatMap(result=>result.suppliers),expanded:!!complete};
    publicLoading=ui.publicLoading=results.length<suppliers.length;
    refreshQuotePrices();
  }));
  if(request===supplierRequest&&!controller.signal.aborted){
    clearTimeout(supplierTimer);
    // Expired quotes need a visible refresh action even if the user has not changed filters.
    supplierTimer=setTimeout(refreshQuotePrices,30500);
  }
}
document.addEventListener('input',event=>{
  const target=event.target;
  if(target.id==='catalog-csv'){previewFile(target,state.catalog);return;}
  const context=open?.type==='picker'?open:ui.page==='parts'&&!dialog.open?ui:null;if(!context)return;
  if(target.id==='file-query'){
    ui.fileQuery=target.value;ui.filePage=0;
    renderRegion('#catalog-ledger');
    const scroll=root.querySelector('#catalog-ledger .table-scroll');
    if(scroll)scroll.scrollTop=0;
    return;
  }
  if(target.id==='quote-labor'){if(target.value==='')delete context.quoteLaborKopeks;else{const value=Number(target.value.replace(',','.'));if(Number.isFinite(value)&&value>=0)context.quoteLaborKopeks=Math.round(value*100);}refreshQuotePrices();}
  if(target.id==='picker-search'){if(context===ui)ui.detailSearch=target.value;else open.q=target.value;clearTimeout(searchTimer);searchTimer=setTimeout(refreshQuotePrices,120);}
  if(target.id==='main-search'&&context===ui){
    stopSupplierRequest();publicResult=ui.publicResult=null;publicError=ui.publicError='';
    let model='';
    try{model=canonicalDevice(ui.q);}catch{ /* Wait for a complete model. */ }
    if(model!==ui.partsModel){
      Object.assign(ui,{partsModel:model,component:'',catalogSource:'',grade:'',frame:'',detailSearch:''});
      delete ui.quoteLaborKopeks;
    }
    supplierTimer=setTimeout(()=>{if(ui.page==='parts'&&!dialog.open&&ui.q.length>=2)void lookupSuppliers(ui.q);},300);
  }
});
document.addEventListener('change',event=>{
  const context=open?.type==='picker'?open:ui.page==='parts'&&!dialog.open?ui:null;
  if(!context)return;
  const key=({'picker-component':'component','picker-grade':'grade','picker-frame':'frame','picker-source':'catalogSource'})[event.target.id];
  if(!key)return;
  context[key]=event.target.value;
  if(key==='component'){
    refreshQuotePrices();
    const order=context===open?state.orders.find(o=>o.id===open.id):null;
    void lookupSuppliers(order?.device||ui.q,order?.id||'');
  }else refreshQuotePrices();
});
async function refreshProcurement(id){const context=open;if(context?.type!=='procurement')return;context.loading=true;context.error='';renderDrawer();try{const res=await apiFetch('/api/procurement?mode='+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({purchaseId:id,revision})});const data=await res.json();if(!res.ok)throw new Error(data.error||'Не удалось проверить корзину.');if(open===context)context.prepared=data.prepared;}catch(error){if(open===context)context.error=error.message;}finally{if(open===context){context.loading=false;renderDrawer();}}}

document.addEventListener('change',event=>{
  const target=event.target,form=target.closest('#sale-form');
  if(!form||!target.hasAttribute('data-sale-kind'))return;
  const draft=readSaleDraft(form),index=Number(target.closest('[data-sale-line]').dataset.saleLine);
  draft.lines[index]={kind:target.value,quantity:draft.lines[index].quantity,price:target.value==='glass'?'500':''};
  open.draft=draft;
  renderDrawer();
});

function refreshConfirmation(){
  if(!open||busy)return;
  if(open.type==='attach')return updateSplit();
  if(open.type==='issue')return refreshIssue(drawer.querySelector('#order-issue-form'),open.issueState,open.issueState.orders.find(order=>order.id===open.id));
  if(open.type==='sale-refund')return refreshSaleRefund(drawer.querySelector('#sale-refund-form'),state,open.id,canPage(ui.session,'finance'));
}
for(const event of ['input','change'])drawer.addEventListener(event,refreshConfirmation);

// Enter in a money or quantity field must not authorize payment or stock movement.
// Both explicit submit buttons remain reachable with Tab and activate with Enter.
drawer.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing||!event.target.matches('#order-issue-form input,#sale-refund-form input,#finance-reverse-form input'))return;
  event.preventDefault();
  if(!event.repeat)drawer.querySelector('button[form="'+event.target.form.id+'"]:enabled')?.focus();
});
