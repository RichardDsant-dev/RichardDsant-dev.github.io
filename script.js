
const elements = document.querySelectorAll(".split-section, .skills-section, .projects-section, .contact-section");
elements.forEach(el => el.classList.add("reveal"));
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

// Pista de corrida no fundo: redesenhada conforme a altura da página
const main = document.querySelector("main");
const track = document.createElementNS("http://www.w3.org/2000/svg", "svg");
track.setAttribute("class", "track");
track.setAttribute("aria-hidden", "true");
main.prepend(track);

function drawTrack() {
  const w = main.clientWidth;
  const h = main.offsetHeight;
  const curves = Math.max(1, Math.round(h / 700));
  const step = (h - 40) / curves;
  let x = w * 0.85;
  let d = `M ${x} 0`;
  for (let i = 0; i < curves; i++) {
    const next = w * (i % 2 ? 0.85 : 0.15);
    const y = i * step;
    d += ` C ${x} ${y + step / 2}, ${next} ${y + step / 2}, ${next} ${y + step}`;
    x = next;
  }
  d += ` L ${x} ${h}`;
  track.setAttribute("viewBox", `0 0 ${w} ${h}`);
  track.innerHTML =
    ["kerb-white", "kerb-red", "asphalt", "center-line"]
      .map(name => `<path class="${name}" d="${d}"/>`).join("") +
    `<pattern id="flag" width="24" height="24" patternUnits="userSpaceOnUse">
       <rect width="24" height="24" fill="#fff"/><path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#171717"/>
     </pattern>
     <rect x="${x - 45}" y="${h - 36}" width="90" height="24" fill="url(#flag)"/>`;
}
new ResizeObserver(drawTrack).observe(main);

// Carrinho que percorre a pista conforme a rolagem (desenhado apontando para a direita)
const layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
layer.setAttribute("class", "car-layer");
layer.setAttribute("aria-hidden", "true");
layer.innerHTML = `<g>
  <g fill="#171717">
    <rect x="-24" y="-24" width="18" height="11" rx="3"/><rect x="-24" y="13" width="18" height="11" rx="3"/>
    <rect x="14" y="-21" width="14" height="9" rx="3"/><rect x="14" y="12" width="14" height="9" rx="3"/>
    <path d="M-18-14h4v28h-4zM19-13h3v26h-3z"/>
    <rect x="-34" y="-16" width="8" height="32" rx="2"/>
  </g>
  <g fill="#C80000">
    <rect x="31" y="-19" width="7" height="38" rx="2"/>
    <path d="M-28-6L-14-12H6L14-5 36-2V2L14 5 6 12H-14L-28 6Z"/>
  </g>
  <ellipse cx="-2" cy="0" rx="8" ry="4.5" fill="#171717"/>
  <circle cx="-4" cy="0" r="3.5" fill="#FFD200"/>
</g>`;
main.prepend(layer);
const car = layer.firstElementChild;

let shown = null;   // posição desenhada (0 a 1)
let frame = 0;
let last = 0;

function scrollProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}

// o carro desliza até a posição da rolagem em vez de saltar direto
function animateCar(now) {
  const goal = scrollProgress();
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  shown = shown === null ? goal : shown + (goal - shown) * (1 - Math.exp(-dt / 180));
  if (Math.abs(goal - shown) < 0.00005) shown = goal;
  placeCar(shown);
  frame = shown === goal ? 0 : requestAnimationFrame(animateCar);
  if (!frame) last = 0;
}

function moveCar() {
  if (!frame) frame = requestAnimationFrame(animateCar);
}

function placeCar(progress) {
  const road = track.querySelector(".asphalt");
  if (!road) return;
  layer.setAttribute("viewBox", track.getAttribute("viewBox"));
  const total = road.getTotalLength();
  // anda pela distância da pista, para a velocidade ser constante
  const low = 60 + progress * (total - 120);
  const p = road.getPointAtLength(low);
  // direção medida um pouco antes e depois, para a virada não tremer
  const a = road.getPointAtLength(Math.max(0, low - 20));
  const b = road.getPointAtLength(Math.min(total, low + 20));
  const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  const scale = main.clientWidth < 620 ? 0.8 : 1.2;
  car.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle}) scale(${scale})`);
}

addEventListener("scroll", moveCar, { passive: true });
addEventListener("resize", moveCar);
new ResizeObserver(moveCar).observe(main);

