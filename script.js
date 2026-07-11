function getBallColorClass(num) {
  if (num <= 10) return "range-1";
  if (num <= 20) return "range-2";
  if (num <= 30) return "range-3";
  if (num <= 40) return "range-4";
  return "range-5";
}

function drawOneSet() {
  const numbers = new Set();
  while (numbers.size < 6) {
    numbers.add(Math.floor(Math.random() * 45) + 1);
  }
  const main = [...numbers].sort((a, b) => a - b);

  let bonus;
  do {
    bonus = Math.floor(Math.random() * 45) + 1;
  } while (numbers.has(bonus));

  return { main, bonus };
}

function createBallElement(num, size = "", extraClass = "") {
  const ball = document.createElement("div");
  ball.className = `ball ${getBallColorClass(num)} ${size} ${extraClass}`.trim();
  ball.textContent = num;
  return ball;
}

function randomBallNumber() {
  return Math.floor(Math.random() * 45) + 1;
}

function spinBall(el, finalNumber, { duration = 700, interval = 45, size = "", extraClass = "" } = {}) {
  return new Promise((resolve) => {
    const start = Date.now();
    el.className = `ball spinning ${size} ${extraClass}`.trim();

    const tick = () => {
      const elapsed = Date.now() - start;
      if (elapsed >= duration) {
        el.textContent = finalNumber;
        el.className = `ball settle ${getBallColorClass(finalNumber)} ${size} ${extraClass}`.trim();
        resolve();
        return;
      }
      const randNum = randomBallNumber();
      el.textContent = randNum;
      el.className = `ball spinning ${getBallColorClass(randNum)} ${size} ${extraClass}`.trim();
      setTimeout(tick, interval);
    };

    tick();
  });
}

async function animateMainDraw(set) {
  const ballsEl = document.getElementById("balls");
  ballsEl.innerHTML = "";

  const mainEls = set.main.map(() => {
    const el = document.createElement("div");
    el.className = "ball";
    ballsEl.appendChild(el);
    return el;
  });

  const plus = document.createElement("span");
  plus.className = "plus";
  plus.textContent = "+";
  ballsEl.appendChild(plus);

  const bonusWrap = document.createElement("div");
  bonusWrap.className = "bonus-wrap";
  const bonusEl = document.createElement("div");
  bonusEl.className = "ball";
  const bonusLabel = document.createElement("span");
  bonusLabel.className = "bonus-label";
  bonusLabel.textContent = "보너스";
  bonusWrap.appendChild(bonusEl);
  bonusWrap.appendChild(bonusLabel);
  ballsEl.appendChild(bonusWrap);

  const spins = mainEls.map((el, i) =>
    spinBall(el, set.main[i], { duration: 650 + i * 150, interval: 45 })
  );
  spins.push(spinBall(bonusEl, set.bonus, { duration: 650 + mainEls.length * 150, interval: 45, extraClass: "bonus" }));

  await Promise.all(spins);
}

function renderResults(sets) {
  const resultsEl = document.getElementById("results");
  resultsEl.innerHTML = "";
  sets.forEach((set, i) => {
    const row = document.createElement("div");
    row.className = "result-row";

    const label = document.createElement("span");
    label.className = "set-label";
    label.textContent = `${i + 1}번`;
    row.appendChild(label);

    set.main.forEach((num) => row.appendChild(createBallElement(num, "")));

    const plus = document.createElement("span");
    plus.className = "plus plus-sm";
    plus.textContent = "+";
    row.appendChild(plus);

    row.appendChild(createBallElement(set.bonus, "", "bonus"));

    resultsEl.appendChild(row);
  });
}

const drawButton = document.getElementById("draw");

drawButton.addEventListener("click", async () => {
  const count = parseInt(document.getElementById("count").value, 10);
  const sets = Array.from({ length: count }, drawOneSet);

  drawButton.disabled = true;
  drawButton.textContent = "추첨 중...";
  document.getElementById("results").innerHTML = "";

  await animateMainDraw(sets[0]);
  renderResults(sets);

  drawButton.disabled = false;
  drawButton.textContent = "번호 추첨하기";
});
