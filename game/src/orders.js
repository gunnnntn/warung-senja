// Warung Senja — menu, ingredients, customers (data + order factory)
(function(){
'use strict';
const INGREDIENTS=[
  {id:'nasi',  name:'Nasi',   key:'1', color:0xe9e2d0},
  {id:'mie',   name:'Mie',    key:'2', color:0xe0bc66},
  {id:'telur', name:'Telur',  key:'3', color:0xf2c14e},
  {id:'ayam',  name:'Ayam',   key:'4', color:0xb07a4a},
  {id:'cabai', name:'Cabai',  key:'5', color:0xb23a2c},
  {id:'bawang',name:'Bawang', key:'6', color:0x9a6a8a},
  {id:'sayur', name:'Sayur',  key:'7', color:0x5d8148},
  {id:'kecap', name:'Kecap',  key:'8', color:0x4a2c18},
];
const RECIPES=[
  {id:'nasgor', name:'Nasi Goreng', unlockDay:1, price:18, items:['nasi','telur','ayam','cabai','kecap']},
  {id:'miegor', name:'Mie Goreng',  unlockDay:1, price:17, items:['mie','telur','sayur','cabai','kecap']},
  {id:'sate',   name:'Sate Ayam',   unlockDay:2, price:22, items:['ayam','cabai','bawang','kecap']},
  {id:'sup',    name:'Sup Sayur',   unlockDay:3, price:16, items:['sayur','ayam','bawang','telur']},
  {id:'rendang',name:'Rendang',     unlockDay:4, price:28, items:['ayam','cabai','bawang','kecap','sayur']},
];
const CUSTOMERS=[
  {name:'Bu Sari',   kind:'sabar',  patience:1.35, tip:1.0},
  {name:'Pak Budi',  kind:'sabar',  patience:1.25, tip:1.0},
  {name:'Mbak Rina', kind:'normal', patience:1.0,  tip:1.15},
  {name:'Mas Dedi',  kind:'normal', patience:1.0,  tip:1.1},
  {name:'Kak Tia',   kind:'buru',   patience:0.62, tip:1.7},
  {name:'Bang Jo',   kind:'buru',   patience:0.7,  tip:1.55},
  {name:'Nek Lastri',kind:'sabar',  patience:1.5,  tip:0.95},
  {name:'Dek Fajar', kind:'normal', patience:0.95, tip:1.2},
];
let orderSeq=0;
function makeOrder(day,rng,force,excludeNames){
  const pool=RECIPES.filter(r=>r.unlockDay<=day);
  const recipe=force&&force.recipe?force.recipe:pool[Math.floor(rng()*pool.length)];
  let custPool=CUSTOMERS.filter(c=>!excludeNames||!excludeNames.includes(c.name));
  if(!custPool.length)custPool=CUSTOMERS;
  const cust=force&&force.customer?force.customer:custPool[Math.floor(rng()*custPool.length)];
  const big=force&&force.big!==undefined?force.big:(day>=2&&rng()<0.16);
  const base=52+recipe.items.length*7; // seconds of patience at normal
  const patience=base*cust.patience*(big?1.45:1);
  return {uid:++orderSeq,recipe,customer:cust,big,
    patienceMax:patience,patience,
    price:Math.round(recipe.price*(big?2:1))};
}
window.WS_DATA={INGREDIENTS,RECIPES,CUSTOMERS,makeOrder,
  ingredientById:id=>INGREDIENTS.find(i=>i.id===id),
  recipeById:id=>RECIPES.find(r=>r.id===id)};
})();
