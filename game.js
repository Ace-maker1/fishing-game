const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('startBtn');

let score = 0;
// 读取已有金币
document.getElementById('coins').textContent = localStorage.getItem('fishing_coins') || '0';

let isPlaying = false;
let fishes = [];
let bullets = [];
let particles = [];
let floatingTexts = [];
let bubbles = [];
let energy = 100;
let animationId = null;
let cannonAngle = -Math.PI / 2;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight * 0.72;
}
window.addEventListener('resize', resize);
resize();

// 气泡
for (let i = 0; i < 25; i++) {
  bubbles.push({
    x: Math.random() * 800,
    y: Math.random() * 600,
    r: 1.5 + Math.random() * 4,
    speed: 0.4 + Math.random() * 1.1
  });
}

function drawFish(fish) {
  const { x, y, size, direction, color, type, finPhase } = fish;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction, 1);

  // 身体
  ctx.beginPath();
  ctx.fillStyle = color;
  if (type === 'big') {
    ctx.ellipse(0, 0, size * 0.85, size * 0.42, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 0, size * 0.7, size * 0.36, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // 尾巴摆动
  const swing = Math.sin(finPhase) * (type === 'big' ? 0.35 : 0.25);
  ctx.beginPath();
  ctx.moveTo(-size * 0.6, 0);
  ctx.lineTo(-size * 1.2, -size * 0.3 + swing * size);
  ctx.lineTo(-size * 1.2, size * 0.3 + swing * size);
  ctx.closePath();
  ctx.fill();

  // 背鳍
  ctx.beginPath();
  ctx.moveTo(size * 0.1, -size * 0.1);
  ctx.lineTo(0, -size * 0.5);
  ctx.lineTo(-size * 0.2, -size * 0.15);
  ctx.closePath();
  ctx.fill();

  // 眼睛
  ctx.beginPath();
  ctx.fillStyle = '#fff';
  ctx.arc(size * 0.35, -size * 0.08, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#111';
  ctx.arc(size * 0.39, -size * 0.08, size * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // 金色大鱼光感
  if (type === 'big') {
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,200,0.6)';
    ctx.lineWidth = 2;
    ctx.ellipse(0, 0, size * 0.9, size * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

class Fish {
  constructor() {
    const r = Math.random();
    this.x = Math.random() > 0.5 ? -60 : canvas.width + 60;
    this.y = 60 + Math.random() * (canvas.height - 160);
    this.finPhase = Math.random() * Math.PI * 2;

    if (r > 0.88) {
      this.size = 38 + Math.random() * 18;
      this.speed = 0.9 + Math.random() * 1.1;
      this.value = 40;
      this.color = '#ffd60a';
      this.type = 'big';
    } else if (r > 0.55) {
      this.size = 24 + Math.random() * 14;
      this.speed = 1.4 + Math.random() * 1.8;
      this.value = 12;
      this.color = '#4cc9f0';
      this.type = 'mid';
    } else {
      this.size = 14 + Math.random() * 10;
      this.speed = 1.8 + Math.random() * 2.4;
      this.value = 3;
      this.color = '#90e0ef';
      this.type = 'small';
    }
    this.direction = this.x < 0 ? 1 : -1;
  }

  update() {
    this.x += this.speed * this.direction;
    this.finPhase += 0.18;
    if (this.x < -120 || this.x > canvas.width + 120) {
      this.direction *= -1;
    }
  }

  draw() {
    drawFish(this);
  }
}

function createParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 1,
      color
    });
  }
}

function createFloatingText(x, y, text) {
  floatingTexts.push({ x, y, text, life: 1.2 });
}

function updateHeader() {
  scoreEl.textContent = score;
}

startBtn.onclick = () => {
  if (isPlaying) return;
  isPlaying = true;
  score = 0;
  energy = 100;
  fishes = [];
  bullets = [];
  particles = [];
  floatingTexts = [];
  updateHeader();
  startBtn.style.display = 'none';
  if (animationId) cancelAnimationFrame(animationId);
  gameLoop();
};

canvas.addEventListener('click', (e) => {
  if (!isPlaying || energy <= 0) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  cannonAngle = Math.atan2(my - (canvas.height - 42), mx - canvas.width / 2);

  bullets.push({
    x: canvas.width / 2,
    y: canvas.height - 42,
    angle: cannonAngle,
    speed: 14
  });
  energy -= 3;
});

function gameLoop() {
  if (!isPlaying) return;

  // 背景
  const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grd.addColorStop(0, '#0096c7');
  grd.addColorStop(0.7, '#0077b6');
  grd.addColorStop(1, '#023e8a');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 气泡
  bubbles.forEach(b => {
    b.y -= b.speed;
    if (b.y < -10) {
      b.y = canvas.height + 10;
      b.x = Math.random() * canvas.width;
    }
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 生成鱼
  if (Math.random() < 0.042) fishes.push(new Fish());

  // 更新鱼
  for (let i = fishes.length - 1; i >= 0; i--) {
    fishes[i].update();
    fishes[i].draw();
  }

  // 子弹
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += Math.cos(b.angle) * b.speed;
    b.y += Math.sin(b.angle) * b.speed;

    ctx.beginPath();
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#48cae4';
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    for (let j = fishes.length - 1; j >= 0; j--) {
      const f = fishes[j];
      if (Math.hypot(b.x - f.x, b.y - f.y) < f.size * 0.55) {
        score += f.value;
        updateHeader();

        // 立刻加金币
        let currentCoins = parseInt(localStorage.getItem('fishing_coins') || '0');
        currentCoins += f.value;
        localStorage.setItem('fishing_coins', currentCoins);
        document.getElementById('coins').textContent = currentCoins;

        createParticles(f.x, f.y, f.color);
        createFloatingText(f.x, f.y - 10, '+' + f.value);
        fishes.splice(j, 1);
        bullets.splice(i, 1);
        break;
      }
    }

    if (b.y < -40 || b.x < -40 || b.x > canvas.width + 40) {
      bullets.splice(i, 1);
    }
  }

  // 粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.025;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // 飘字
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const t = floatingTexts[i];
    t.y -= 1.5;
    t.life -= 0.018;
    ctx.globalAlpha = Math.max(0, t.life);
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(t.text, t.x, t.y);
    ctx.globalAlpha = 1;
    if (t.life <= 0) floatingTexts.splice(i, 1);
  }

  // 炮台
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height - 42);
  ctx.rotate(cannonAngle + Math.PI / 2);

  ctx.fillStyle = '#343a40';
  ctx.beginPath();
  ctx.arc(0, 8, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ced4da';
  ctx.fillRect(-9, -60, 18, 62);
  ctx.fillStyle = '#adb5bd';
  ctx.fillRect(-6, -58, 12, 20);

  ctx.restore();

  // 能量条
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(10, 12, 120, 18);
  ctx.fillStyle = energy > 30 ? '#4cc9f0' : '#ff6b6b';
  ctx.fillRect(10, 12, Math.max(0, energy * 1.2), 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(10, 12, 120, 18);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText('能量 ' + Math.max(0, Math.floor(energy)), 18, 25);

  if (energy <= 0) {
    isPlaying = false;
    startBtn.style.display = 'inline-block';
    startBtn.textContent = '再来一局';
    tg.showAlert('游戏结束！本局得分：' + score);
    return;
  }

  animationId = requestAnimationFrame(gameLoop);
}
