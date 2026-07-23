const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const coinsEl = document.getElementById('coins');
const startBtn = document.getElementById('startBtn');

let score = 0;
let isPlaying = false;
let fishes = [];
let bullets = [];
let energy = 100;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight * 0.7;
}
window.addEventListener('resize', resize);
resize();

class Fish {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * (canvas.height - 80);
    this.size = 20 + Math.random() * 30;
    this.speed = 1 + Math.random() * 2;
    this.direction = Math.random() > 0.5 ? 1 : -1;
    this.value = this.size > 40 ? 20 : this.size > 30 ? 5 : 1;
  }
  update() {
    this.x += this.speed * this.direction;
    if (this.x < -50 || this.x > canvas.width + 50) {
      this.direction *= -1;
    }
  }
  draw() {
    ctx.fillStyle = this.value >= 20 ? 'gold' : '#4cc9f0';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

startBtn.onclick = () => {
  if (isPlaying) return;
  isPlaying = true;
  score = 0;
  energy = 100;
  fishes = [];
  bullets = [];
  scoreEl.textContent = 0;
  gameLoop();
};

canvas.addEventListener('click', (e) => {
  if (!isPlaying || energy <= 0) return;
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  bullets.push({
    x: canvas.width / 2,
    y: canvas.height - 20,
    targetX: x,
    targetY: y
  });
  energy -= 5;
});

function gameLoop() {
  if (!isPlaying) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 生成鱼
  if (Math.random() < 0.03) {
    fishes.push(new Fish());
  }

  // 更新鱼
  fishes.forEach((fish, i) => {
    fish.update();
    fish.draw();
  });

  // 更新子弹
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += (b.targetX - b.x) * 0.15;
    b.y += (b.targetY - b.y) * 0.15;

    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
    ctx.fill();

    // 碰撞检测
    for (let j = fishes.length - 1; j >= 0; j--) {
      const fish = fishes[j];
      const dist = Math.hypot(b.x - fish.x, b.y - fish.y);
      if (dist < fish.size / 2 + 6) {
        score += fish.value;
        scoreEl.textContent = score;
        fishes.splice(j, 1);
        bullets.splice(i, 1);
        break;
      }
    }

    // 子弹飞出屏幕就删除
    if (b.y < 0 || b.x < 0 || b.x > canvas.width) {
      bullets.splice(i, 1);
    }
  }

  if (energy <= 0) {
    isPlaying = false;
    alert('游戏结束！本局得分：' + score);
    return;
  }

  requestAnimationFrame(gameLoop);
}