const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let gamePhase = 1; // 1:第1フェーズ, 2:第2フェーズ, 3:ボス
let phaseTimer = 120; // フェーズ表示用
let gameState = "wave"; // wave, bossSpawn, bossFight, clear

// キャラ立ち絵
let charImages = {
  "Lily00": {normal: new Image(), up: new Image(), down: new Image(), dead: new Image()},
  "若凪": {normal: new Image(), up: new Image(), down: new Image(), dead: new Image()},
  "柚茶": {normal: new Image(), up: new Image(), down: new Image(), dead: new Image()},
  "とるま": {normal: new Image(), up: new Image(), down: new Image(), dead: new Image()}
};

// 画像ロード
charImages["Lily00"].normal.src="images/Lily00_normal.png";
charImages["Lily00"].up.src="images/Lily00_up.png";
charImages["Lily00"].down.src="images/Lily00_down.png";
charImages["Lily00"].dead.src="images/Lily00_dead.png";

charImages["若凪"].normal.src="images/若凪_normal.png";
charImages["若凪"].up.src="images/若凪_up.png";
charImages["若凪"].down.src="images/若凪_down.png";
charImages["若凪"].dead.src="images/若凪_dead.png";

charImages["柚茶"].normal.src="images/柚茶_normal.png";
charImages["柚茶"].up.src="images/柚茶_up.png";
charImages["柚茶"].down.src="images/柚茶_down.png";
charImages["柚茶"].dead.src="images/柚茶_dead.png";

charImages["とるま"].normal.src="images/とるま_normal.png";
charImages["とるま"].up.src="images/とるま_up.png";
charImages["とるま"].down.src="images/とるま_down.png";
charImages["とるま"].dead.src="images/とるま_dead.png";

// キャラデータ
let characters = [
  {name:"Lily00",x:100,y:200,type:"warrior",hp:120,maxHp:120,skillCD:0,ultCD:0,isAttacking:false,attackFrame:0,attackTimer:0,contactTimer:0,attackPower:10},
  {name:"若凪",x:200,y:200,type:"engineer",hp:100,maxHp:100,skillCD:0,ultCD:0,isAttacking:false,attackFrame:0,attackTimer:0,contactTimer:0,attackPower:10},
  {name:"柚茶",x:300,y:200,type:"mage",hp:70,maxHp:70,skillCD:0,ultCD:0,isAttacking:false,attackFrame:0,attackTimer:0,contactTimer:0,attackPower:10},
  {name:"とるま",x:400,y:200,type:"ninja",hp:80,maxHp:80,skillCD:0,ultCD:0,isAttacking:false,attackFrame:0,attackTimer:0,contactTimer:0,attackPower:10}
];

let enemies=[];
let boss=null;
let selected = characters[0]; 
let enemyBullets=[];
let effects=[];
let damageTexts=[];
let turrets=[];
let timeStop=false;
let timeStopTimer=0;

// 雑魚生成
function spawnWave(){
  enemies=[];
  if(gamePhase===1){
    for(let i=0;i<12;i++){
      enemies.push({x:700+Math.random()*200,y:50+Math.random()*400,hp:50,speed:0.35});
    }
  } else if(gamePhase===2){
    for(let i=0;i<18;i++){
      enemies.push({x:700+Math.random()*200,y:50+Math.random()*400,hp:60,speed:0.4});
    }
  }
  phaseTimer=120;
}

// ボス生成
function spawnBoss(){
  boss={x:800,y:250,hp:2000,maxHp:2000,speed:0.4};
  gamePhase=3;
  phaseTimer=120;
}

// ダメージ表示
function showDamage(x,y,d){
  damageTexts.push({x:x,y:y,value:d,life:60});
}

// 弾を撃つ
function shootBullet(shooter,target,damage=5,fromPlayer=false){
  if(!shooter || !target) return;
  if(shooter.hp<=0) return;
  enemyBullets.push({
    x:shooter.x,
    y:shooter.y,
    dx:(target.x-shooter.x)/50,
    dy:(target.y-shooter.y)/50,
    life:200,
    damage:damage,
    fromPlayer:fromPlayer
  });
}

// キャラ自動攻撃
function shootBulletFromCharacter(c){
  if(c.hp<=0) return; // HP0なら攻撃しない
  if(enemies.length===0 && !boss) return;
  let target = (boss && Math.random()<0.3) ? boss : enemies[Math.floor(Math.random()*enemies.length)];
  shootBullet(c,target,c.attackPower,true);
}

// スキル / 必殺
function useSkill(c){
  if(c.hp<=0) return; 
  c.isAttacking=true;
  c.attackFrame=0;

  if(c.type==="engineer"){ 
    // 若凪: 5発連続弾
    for(let i=0;i<5;i++){
      setTimeout(()=>{
        if(enemies.length>0){
          let target = enemies[Math.floor(Math.random()*enemies.length)];
          shootBullet(c,target,15,true);
        }
      }, i*150);
    }
  }

  if(c.type==="mage"){ 
    // 味方回復(80%)
    characters.forEach(ch=>{
      if(ch.hp>0 && ch!==c){ 
        let heal=Math.floor(ch.hp*0.8);
        ch.hp=Math.min(ch.hp+heal,ch.maxHp);
        showDamage(ch.x,ch.y,heal);
      }
    }); 
  }

  if(c.type==="warrior"){ 
    // Lily00: 敵全体ダメージ
    enemies.forEach(e=>{ e.hp-=30; showDamage(e.x,e.y,30); });
    if(boss){ boss.hp-=30; showDamage(boss.x,boss.y,30); }
  }

  if(c.type==="ninja"){ 
    // とるま: ノックバック
    let knock=50;
    enemies.forEach(e=>{
      let dx=e.x-c.x; let dy=e.y-c.y; let dist=Math.hypot(dx,dy);
      if(dist<100){ e.x+=dx/dist*knock; e.y+=dy/dist*knock; }
    });
    if(boss){
      let dx=boss.x-c.x; let dy=boss.y-c.y; let dist=Math.hypot(dx,dy);
      if(dist<100){ boss.x+=dx/dist*knock; boss.y+=dy/dist*knock; }
    }
  }
}

function useUltimate(c){
  if(c.hp<=0) return; 
  if(c.type==="engineer"){ 
    // 若凪ULT: 敵全体移動速度DOWN
    enemies.forEach(e=>{ e.speed*=0.8; });
    if(boss) boss.speed*=0.8;
  }
  if(c.type==="mage"){ 
    // 柚茶ULT: ランダム3体ダメージ
    for(let i=0;i<3;i++){
      if(enemies.length>0){
        let e=enemies[Math.floor(Math.random()*enemies.length)];
        e.hp-=50; showDamage(e.x,e.y,50);
      } else if(boss){
        boss.hp-=50; showDamage(boss.x,boss.y,50);
      }
    }
  }
  if(c.type==="warrior"){ 
    // Lily00ULT: 5秒間持続ダメージ
    for(let t=0;t<300;t+=10){
      setTimeout(()=>{
        enemies.forEach(e=>{ e.hp-=5; showDamage(e.x,e.y,5); });
        if(boss){ boss.hp-=5; showDamage(boss.x,boss.y,5); }
      }, t*16.67);
    }
  }
  if(c.type==="ninja"){ 
    // とるまULT: 味方全体攻撃力+30%
    characters.forEach(ch=>{ if(ch.hp>0) ch.attackPower=Math.floor(ch.attackPower*1.3); });
  }
}

// ドラッグ操作
canvas.addEventListener("mousedown", e=>{
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  characters.forEach(c=>{
    if(c.hp>0 && Math.hypot(mx-c.x,my-c.y)<32) selected=c;
  });
});
canvas.addEventListener("mousemove", e=>{
  if(selected && selected.hp>0){
    const rect = canvas.getBoundingClientRect();
    selected.x = Math.min(Math.max(e.clientX - rect.left,32),canvas.width-32);
    selected.y = Math.min(Math.max(e.clientY - rect.top,32),canvas.height-32);
  }
});
canvas.addEventListener("mouseup", ()=>{ selected=null; });

// キー操作
document.addEventListener("keydown", e=>{
  const key=e.key.toLowerCase();
  if(key==="1") selected=characters[1];
  if(key==="2") selected=characters[2];
  if(key==="3") selected=characters[0];
  if(key==="4") selected=characters[3];
  if(!selected || selected.hp<=0) return;

  const speed=4;
  if(key==="w") selected.y=Math.max(selected.y-speed,32);
  if(key==="s") selected.y=Math.min(selected.y+speed,canvas.height-32);
  if(key==="a") selected.x=Math.max(selected.x-speed,32);
  if(key==="d") selected.x=Math.min(selected.x+speed,canvas.width-32);

  if(key==="q" && selected.ultCD<=0){ useUltimate(selected); selected.ultCD=900; }
  if((key==="e" || e.code==="Space") && selected.skillCD<=0){ useSkill(selected); selected.skillCD=300; }
});

// 描画
function drawCharacters(){
  characters.forEach(c=>{
    let img = c.hp>0 ? (c.isAttacking?(c.attackFrame<5?charImages[c.name].up:charImages[c.name].down):charImages[c.name].normal) : charImages[c.name].dead;
    ctx.drawImage(img,c.x-32,c.y-48,64,64);

    if(c.hp>0){
      ctx.fillStyle="red";
      ctx.fillRect(c.x-20,c.y-25,40,5);
      ctx.fillStyle="lime";
      ctx.fillRect(c.x-20,c.y-25,40*(c.hp/c.maxHp),5);
    }

  });
}

function drawEnemies(){
  enemies.forEach(e=>{
    ctx.fillStyle="purple"; ctx.beginPath(); ctx.arc(e.x,e.y,15,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="red"; ctx.fillRect(e.x-15,e.y-25,30,5);
    ctx.fillStyle="lime"; ctx.fillRect(e.x-15,e.y-25,30*(e.hp/50),5);
  });
  if(boss){
    ctx.fillStyle="darkred"; ctx.beginPath(); ctx.arc(boss.x,boss.y,45,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="red"; ctx.fillRect(250,20,400,20);
    ctx.fillStyle="lime"; ctx.fillRect(250,20,400*(boss.hp/boss.maxHp),20);
  }
}

function drawEffects(){ effects.forEach(e=>{ ctx.strokeStyle=e.color; ctx.beginPath(); ctx.arc(e.x,e.y,e.radius,0,Math.PI*2); ctx.stroke(); e.radius+=2; e.life--; }); effects=effects.filter(e=>e.life>0); }
function drawBullets(){ enemyBullets.forEach(b=>{ ctx.fillStyle=b.fromPlayer?"cyan":"orange"; ctx.beginPath(); ctx.arc(b.x,b.y,5,0,Math.PI*2); ctx.fill(); }); }
function drawDamageTexts(){ damageTexts.forEach(t=>{ ctx.fillStyle="red"; ctx.font="16px Arial"; ctx.fillText(t.value,t.x,t.y); t.y-=0.5; t.life--; }); damageTexts=damageTexts.filter(t=>t.life>0); }

function drawPhase(){
  if(phaseTimer>0){
    ctx.fillStyle="yellow"; ctx.font="60px Arial"; ctx.textAlign="center";
    let text="";
    if(gamePhase===1) text="第1フェーズ";
    else if(gamePhase===2) text="第2フェーズ";
    else if(gamePhase===3) text="BOSS";
    ctx.fillText(text,canvas.width/2,canvas.height/2);
    phaseTimer--; ctx.textAlign="start";
  }
}

// 更新処理
function update(){
  characters.forEach(c=>{
    if(c.hp<=0) return;
    if(c.skillCD>0) c.skillCD--;
    if(c.ultCD>0) c.ultCD--;
    if(c.isAttacking){ c.attackFrame++; if(c.attackFrame>10){ c.isAttacking=false; c.attackFrame=0; } }

    c.attackTimer++;
    if(c.attackTimer>=60){ shootBulletFromCharacter(c); c.attackTimer=0; }
  });

  if(timeStop){ timeStopTimer--; if(timeStopTimer<=0) timeStop=false; }

  enemies.forEach(e=>{
    if(timeStop) return;
    let aliveChars = characters.filter(c=>c.hp>0);
    if(aliveChars.length===0) return;
    let target=aliveChars[Math.floor(Math.random()*aliveChars.length)];
    let dx=target.x-e.x, dy=target.y-e.y, dist=Math.hypot(dx,dy);
    if(dist>0){ e.x+=dx/dist*e.speed; e.y+=dy/dist*e.speed; }
    if(Math.random()<0.005){ shootBullet(e,target); }
  });

  enemyBullets.forEach(b=>{
    b.x+=b.dx; b.y+=b.dy; b.life--;
    if(b.fromPlayer){
      enemies.forEach(e=>{ if(Math.hypot(e.x-b.x,e.y-b.y)<15){ e.hp-=b.damage; showDamage(e.x,e.y,b.damage); b.life=0; } });
      if(boss && Math.hypot(boss.x-b.x,boss.y-b.y)<45){ boss.hp-=b.damage; showDamage(boss.x,boss.y,b.damage); b.life=0; }
    } else {
      characters.forEach(c=>{ if(c.hp>0 && Math.hypot(c.x-b.x,c.y-b.y)<15){ c.hp-=b.damage||5; showDamage(c.x,c.y,b.damage||5); b.life=0; } });
    }
  });
  enemyBullets=enemyBullets.filter(b=>b.life>0);

  characters.forEach(c=>{
    if(c.hp<=0) return;
    c.contactTimer++;
    enemies.forEach(e=>{ if(Math.hypot(c.x-e.x,c.y-e.y)<20 && c.contactTimer%30===0){ c.hp-=5; showDamage(c.x,c.y,5); } });
    if(boss && Math.hypot(c.x-boss.x,c.y-boss.y)<50 && c.contactTimer%30===0){ c.hp-=10; showDamage(c.x,c.y,10); }
  });

  enemies=enemies.filter(e=>e.hp>0);
  if(boss && boss.hp<=0){ boss=null; gameState="clear"; }

  // フェーズ進行
  if(gamePhase===1 && enemies.length===0){ gamePhase=2; spawnWave(); gameState="wave"; }
  else if(gamePhase===2 && enemies.length===0){ spawnBoss(); gameState="bossFight"; }

  // ボス追従移動
  if(boss){
    let aliveChars = characters.filter(c=>c.hp>0);
    if(aliveChars.length>0){
      let target=aliveChars[Math.floor(Math.random()*aliveChars.length)];
      let dx=target.x-boss.x, dy=target.y-boss.y, dist=Math.hypot(dx,dy);
      if(dist>0){ boss.x+=dx/dist*boss.speed; boss.y+=dy/dist*boss.speed; }
    }
  }
}

// 全描画
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawCharacters(); drawEnemies(); drawEffects(); drawBullets(); drawDamageTexts(); drawPhase();

  if(selected && selected.hp>0){
    ctx.fillStyle="white"; ctx.font="16px Arial";
    ctx.fillText("Character: "+selected.name,20,20);
    ctx.fillText("Skill CD (E/Space): "+Math.ceil(selected.skillCD/60),20,40);
    ctx.fillText("Ultimate CD (Q): "+Math.ceil(selected.ultCD/60),20,60);
  }

  if(gameState==="clear"){
    ctx.fillStyle="yellow"; ctx.font="40px Arial";
    ctx.fillText("STAGE CLEAR!",canvas.width/2,canvas.height/2);
  }
}

// ゲームループ
spawnWave();
function gameLoop(){ update(); draw(); requestAnimationFrame(gameLoop); }
gameLoop();