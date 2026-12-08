import assert from 'node:assert/strict';
import {estimateRepair,roundRepairQuote} from '../public/remobile/pricing.js';
import {repairQuotes} from '../public/remobile/repair-quotes.js';

const battery={id:'battery',name:'Аккумулятор',unitCost:69000};
const base=estimateRepair({device:'Samsung Galaxy A54',part:battery,source:'stock',manualLaborKopeks:150000});
assert.equal(base.partKopeks,69000);
assert.equal(base.laborKopeks,150000);
assert.equal(base.roundingKopeks,31000);
assert.equal(base.repairKopeks,250000);
assert.equal(roundRepairQuote(250000),250000);
assert.equal(roundRepairQuote(250001),300000);

const anotherPart=estimateRepair({device:'Samsung Galaxy A54',part:battery,source:'stock',manualLaborKopeks:150000,otherPartsKopeks:35000});
assert.equal(anotherPart.repairKopeks,300000);
assert.equal(anotherPart.roundingKopeks,46000);
const display={name:'Оригинальный дисплей Samsung A54',unitCost:690000};
const displayQuote=estimateRepair({device:'Samsung Galaxy A54',part:display,source:'stock'});
assert.equal(displayQuote.partKopeks,690000);
assert.equal(displayQuote.laborKopeks,350000);
assert.equal(displayQuote.repairKopeks,1050000);
assert.equal(repairQuotes([{part:battery,source:'stock'}],{laborKopeks:150000})[0].repairKopeks,250000);
console.log('Проверено округление суммы ремонта вверх до 500 ₽');
