/* Prova la web app delle iscrizioni (google/iscrizioni/Codice.gs) senza toccare
   niente di vero: finge foglio, mail, Drive e cache di Google, con un orologio
   e tempi di risposta inventati e 63 soci inventati.
   Si lancia con: node storico/strumenti/iscrizioni-finte.js */
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
function crea(file){
 let ora=Date.parse('2026-12-25T10:00:00+01:00');const S={letture:0,mail:[],quota:1500,lockOk:true,lockAtteso:[],errore:null};
 const costa=(ms)=>{ora+=ms};
 class D extends Date{constructor(...a){a.length?super(...a):super(ora)}static now(){return ora}}
 const fogli={};
 const cella=(s,r,c)=>(s.d[r-1]||[])[c-1]??'';
 const Range=(s,r,c,nr=1,nc=1)=>({getDisplayValues(){S.letture++;costa(150);return Array.from({length:nr},(_,i)=>Array.from({length:nc},(_,j)=>{let v=cella(s,r+i,c+j);if(v instanceof Date)v='25/12/2026';return String(v).replace(/^'/,'')}))},getDisplayValue(){return this.getDisplayValues()[0][0]},setValue(v){costa(80);while(s.d.length<r)s.d.push([]);s.d[r-1][c-1]=v;return this},setNumberFormat(){return this},clearContent(){for(let i=r;i<r+nr;i++)if(s.d[i-1])s.d[i-1]=[];return this},setRichTextValue(){s.d[r-1][c-1]='pdf';return this}});
 const Sheet=(nome,d)=>({nome,d,getParent(){return F},getSheetId(){return this.nome},getName(){return this.nome},setName(n){delete fogli[this.nome];this.nome=n;fogli[n]=this;return this},getLastRow(){S.letture++;costa(60);let u=0;this.d.forEach((r,i)=>{if(r.some(x=>x!==undefined&&x!==''))u=i+1});return u},getLastColumn(){return this.d[0].length},getMaxRows(){return 500},getMaxColumns(){return 12},insertRowsAfter(){},getRange(r,c,nr,nc){return Range(this,r,c,nr,nc)},copyTo(){const n=Sheet('Copia di '+this.nome,this.d.map(r=>[...r]));fogli[n.nome]=n;return n}});
 const H=['#','Nome cognome','Data tesseramento','DD?','Link al modulo','Pagato?','Modalità pagamento','Data pagamento','Email','Note'];
 const righe=[H];for(let i=1;i<=63;i++)righe.push([String(i).padStart(3,'0'),'Socio'+String.fromCharCode(97+i%26)+String.fromCharCode(97+Math.floor(i/26))+' Prova','01/02/2026','Sì','','Sì','PayPal','01/02/2026','socio'+i+'@example.org','']);
 fogli['TESSERATI 2026']=Sheet('TESSERATI 2026',righe);
 const F={getSheetByName(n){costa(30);return fogli[n]||null},getSheets(){return Object.values(fogli)},setActiveSheet(){},moveActiveSheet(){},getName(){return 'finto'},getUrl(){return 'url'}};
 const props={ATTIVO:'si',FOGLIO_ID:'f',CARTELLA_DOMANDE_ID:'c',DESTINATARIO:'ciao@example.org',PAYPAL_ME:'https://paypal.me/x',IBAN:'IT00',QUOTE:'{"2026":15,"2027":10}',INFORMATIVA:'v1',STATUTO:'v1',STATUTO_URL:'https://x',CAMPAGNA_DAL:'2026-12-25'};
 const P={getProperties(){costa(50);return {...props}},getProperty(k){costa(20);return props[k]??null},setProperty(k,v){costa(30);if(v.length>9000)throw new Error('9KB');props[k]=v},deleteProperty(k){delete props[k]}};
 const cache={};const C={get(k){const x=cache[k];return x&&x.f>ora?x.v:null},put(k,v,s=600){if(s>21600)throw new Error('oltre 21600');cache[k]={v,f:ora+s*1000}},remove(k){delete cache[k]},removeAll(a){a.forEach(k=>delete cache[k])}};
 const blob={getAs(){return this},setName(){return this},getBlob(){return this}};
 const g={Date:D,console:{log(){},error(e){S.ultimo=String(e)}},PropertiesService:{getScriptProperties:()=>P},CacheService:{getScriptCache:()=>C},LockService:{getScriptLock:()=>({tryLock(ms){S.lockAtteso.push(ms);if(!S.lockOk)ora+=ms;return S.lockOk},releaseLock(){}})},
 SpreadsheetApp:{openById(){costa(300);if(S.errore)throw new Error(S.errore);return F},flush(){costa(200)},newRichTextValue(){const b={setText(){return b},setLinkUrl(){return b},build(){return{}}};return b}},
 MailApp:{getRemainingDailyQuota(){costa(20);return S.quota},sendEmail(m){costa(500);const n=String(m.to).split(',').length+(m.bcc?1:0);if(S.quota<n)throw new Error('Service invoked too many times for one day: email.');S.quota-=n;S.mail.push(m)}},
 HtmlService:{createTemplateFromFile(){return{evaluate(){costa(3000);return{getBlob(){return blob}}}}}},DriveApp:{getFolderById(){return{createFile(){costa(1500);return{getId:()=>'pdf',getUrl:()=>'u'}},getName(){}}},getFileById(){return{getBlob:()=>blob,setName(){},getUrl:()=>'u'}}},UrlFetchApp:{fetch(){costa(400);return{getBlob:()=>blob,getResponseCode:()=>200}}},
 ContentService:{MimeType:{},createTextOutput(t){return{t,setMimeType(){return this}}}},Session:{},ScriptApp:{},
 Utilities:{Charset:{},DigestAlgorithm:{},getUuid:()=>crypto.randomUUID(),computeDigest:(a,t)=>[...crypto.createHash('sha256').update(t).digest()],formatDate(d,f,m){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return m.replace(/'([^']*)'/g,'$1').replace('yyyy',p.year).replace('MM',p.month).replace('dd',p.day).replace('HH',p.hour).replace('mm',p.minute)}}};
 vm.createContext(g);vm.runInContext(fs.readFileSync(file,'utf8')+';this.LIMITI=LIMITI;this.registro=registro;',g);
 let k=0;const invia=(d)=>JSON.parse(g.doPost({postData:{contents:JSON.stringify({chiave:'chiave-di-prova-'+String(++k).padStart(6,'0'),tempo_ms:9000,...d})}}).t);
 const cc=(i)=>String.fromCharCode(97+i%26)+String.fromCharCode(97+Math.floor(i/26)%26);
 return {g,S,fogli,props,avanti:ms=>ora+=ms,ora:()=>ora,
  rinnovo:(i,x={})=>invia({tipo:'rinnovo',nome:'Socio'+cc(i),cognome:'Prova',email:'socio'+i+'@example.org',pagamento:'paypal',...x}),
  domanda:(i,x={})=>invia({nome:'Nuovo'+cc(i),cognome:'Prova',email:'nuovo'+i+'@example.org',pagamento:'bonifico',luogo_nascita:'Rimini',via:'Via Uno 1',comune:'Rimini',provincia:'RN',cap:'47921',cellulare:'',data_nascita:'1995-05-05',ammissione:true,maggiorenne:true,statuto:'v1',informativa:'v1',...x})};
};

const f=require('path').join(__dirname,'../../google/iscrizioni/Codice.gs');
const st=(a)=>a.g.registro.domande().map(x=>[x.codice,x.stato,x.numero||'',x.errore||''].join(' ')).join(' | ');
const giri=(a,n)=>{for(let i=0;i<n;i++){a.avanti(60000);a.g.controllaPagamenti()}};
{const a=crea(f);a.rinnovo(3);a.avanti(8*60000);const T=a.fogli['TESSERATI 2027'];T.d[1][5]='Sì';giri(a,1);T.d[1][5]='No';giri(a,5);console.log('Sì tolto subito:',st(a),'siDal',a.g.registro.domande()[0].siDal);T.d[1][5]='Sì';giri(a,5);console.log('  rimesso:',st(a),'foglio #',T.d[1][0]);}
{const a=crea(f);a.domanda(1);a.fogli['TESSERATI 2027'].d.push([ '', 'Carta Uno','','No','','Sì','Cash','','carta@example.org','a mano']);a.avanti(8*60000);giri(a,5);console.log('riga cartacea numerata:',a.fogli['TESSERATI 2027'].d.map(r=>r[0]).join(','));}
{const a=crea(f);a.rinnovo(3);a.avanti(8*60000);const T=a.fogli['TESSERATI 2027'];T.d.push([]);T.d.splice(1,0,['','Riga nuova','','','','No','','','','']);T.d[2][5]='Sì';giri(a,5);console.log('foglio riordinato:',st(a),T.d.map(r=>r[0]).join(','));}
{const a=crea(f);a.S.quota=5;const r=a.domanda(1);console.log('domanda senza mail rimaste: ok',r.ok,st(a));a.S.quota=1500;giri(a,20);console.log('  poi:',a.S.mail.map(m=>m.subject.slice(0,45)));}
{const a=crea(f);const o=a.g.MailApp.sendEmail;let n=0;a.g.MailApp.sendEmail=(m)=>{if(m.to==='nuovo1@example.org'){n++;throw new Error('Invalid email')}return o(m)};a.domanda(1);a.avanti(8*60000);giri(a,180);console.log('indirizzo rifiutato: tentativi',n,'(6 al massimo)',st(a));a.g.riepilogoQuotidiano();console.log('  riepilogo:',/PDF o mail non riusciti/.test(a.S.mail.at(-1).body));}
{const a=crea(f);const r=a.rinnovo(3,{email:'sconosciuta@example.org'});console.log('email sconosciuta: ok',r.ok,a.S.mail.map(m=>m.subject.slice(0,40)));}
{const a=crea(f);a.g.verifica&&console.log('verifica ok');for(let i=1;i<=63;i++)a.rinnovo(i);a.avanti(8*60000);a.fogli['TESSERATI 2027'].d.slice(1,64).forEach(r=>r[5]='Sì');const t=a.ora();giri(a,12);const x=a.g.registro.domande();console.log('63 pagati insieme: confermati in',Math.round((a.ora()-t)/60000),'minuti',x.filter(d=>d.stato==='pagata').length,'numeri giusti',x.filter(d=>Number(d.numero)===Number(d.numeroPrima)).length,'mail',a.S.mail.length,'quota rimasta',a.S.quota);}
{const a=crea(f);const ok=[];for(let i=1;i<=63;i++){if(i<=40)ok.push(a.domanda(i).ok);ok.push(a.rinnovo(i).ok)}a.avanti(8*60000);const l=a.S.letture;a.g.controllaPagamenti();console.log('40 domande e 63 rinnovi insieme: registrati',ok.filter(Boolean).length,'su',ok.length,'| letture del foglio in un giro',a.S.letture-l);}
