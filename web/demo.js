// Feedgap 데모 화면용 가짜 데이터 (스토어 스크린샷 촬영용)
// 실제 유튜브 영상·채널·인물·상표가 전혀 나오지 않도록, 제목·채널 이름·썸네일을 모두 직접 만들어요.
// 켜는 법: 주소 끝에 ?demo=1  /  끄는 법: ?demo=0  (앱 안에서는 '영상 N개' 글자를 7번 연속 누르면 켜고 꺼져요)
window.FEEDGAP_DEMO = (() => {
  // ---- 정해진 순서로 나오는 난수 (매번 같은 화면이 나오도록) ----
  function rng(seed) {
    let s = 0;
    for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const svgUri = (body, w = 320, h = 180) =>
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
  const grad = (id, a, b, vertical = true) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  function stars(r, n, maxY) {
    let s = "";
    for (let i = 0; i < n; i++) {
      s += `<circle cx="${(r() * 320).toFixed(1)}" cy="${(r() * maxY).toFixed(1)}" r="${(0.5 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
    }
    return s;
  }

  // ---- 썸네일 그림 (320x180) ----
  const SCENES = {
    camping(r) {
      const sky = pick(r, [["#1d2b53", "#7e5aa6"], ["#0f2027", "#2c5364"], ["#232b5c", "#c06c84"]]);
      return `<defs>${grad("s", sky[0], sky[1])}<radialGradient id="f"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
        <rect width="320" height="180" fill="url(#s)"/>${stars(r, 40, 90)}
        <circle cx="${250 + r() * 30}" cy="40" r="16" fill="#fdf3c4"/>
        <path d="M0 120 L60 70 L110 110 L170 55 L240 115 L290 80 L320 100 L320 180 L0 180Z" fill="#2a2f4f" opacity=".9"/>
        <path d="M0 140 L80 105 L160 135 L250 110 L320 130 L320 180 L0 180Z" fill="#1b1f36"/>
        <circle cx="210" cy="150" r="40" fill="url(#f)" opacity=".8"/>
        <path d="M70 158 L110 100 L150 158Z" fill="#f4a259"/><path d="M110 100 L120 158 L100 158Z" fill="#7a3e1d"/>
        <path d="M200 160 Q205 140 210 132 Q214 145 220 160Z" fill="#ffb347"/><path d="M205 160 Q208 150 211 144 Q214 152 216 160Z" fill="#fff1a8"/>
        <rect x="195" y="158" width="32" height="4" rx="2" fill="#5b3a22"/>`;
    },
    snow(r) {
      const sky = pick(r, [["#a1c4fd", "#c2e9fb"], ["#3a4d7a", "#8aa4d6"], ["#5f72bd", "#9b8ec4"]]);
      let flakes = "";
      for (let i = 0; i < 35; i++) flakes += `<circle cx="${(r() * 320).toFixed(1)}" cy="${(r() * 170).toFixed(1)}" r="${(0.8 + r() * 1.8).toFixed(1)}" fill="#fff" opacity=".85"/>`;
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <path d="M0 110 L50 75 L95 105 L150 60 L210 105 L265 70 L320 100 L320 180 L0 180Z" fill="#eef3fb" opacity=".75"/>
        <path d="M0 140 Q90 110 180 135 T320 125 L320 180 L0 180Z" fill="#fff"/>
        <path d="M30 150 L45 112 L60 150Z M48 150 L62 120 L76 150Z" fill="#2f5d50"/>
        <path d="M238 150 L252 116 L266 150Z M256 150 L272 108 L288 150Z" fill="#2f5d50"/>
        <rect x="128" y="112" width="70" height="40" fill="#7a4b2a"/><path d="M120 114 L163 84 L206 114Z" fill="#f5f7fb"/>
        <rect x="140" y="122" width="16" height="14" fill="#ffd27a"/><rect x="170" y="126" width="16" height="26" fill="#4b2e1a"/>
        <rect x="185" y="88" width="8" height="16" fill="#5b3a22"/>${flakes}`;
    },
    cooking(r) {
      const bg = pick(r, [["#f6d365", "#fda085"], ["#ffecd2", "#fcb69f"], ["#f9d29d", "#e8846b"]]);
      const soup = pick(r, ["#e2583e", "#f2a541", "#c9a26b"]);
      return `<defs>${grad("s", bg[0], bg[1], false)}</defs><rect width="320" height="180" fill="url(#s)"/>
        <ellipse cx="160" cy="150" rx="150" ry="24" fill="#000" opacity=".08"/>
        <path d="M90 100 Q160 190 230 100Z" fill="#fff"/><ellipse cx="160" cy="100" rx="70" ry="14" fill="#fafafa"/>
        <ellipse cx="160" cy="101" rx="62" ry="10" fill="${soup}"/>
        <path d="M120 100 q10 -6 20 0 t20 0 t20 0 t20 0" stroke="#ffe8a3" stroke-width="3" fill="none"/>
        <circle cx="140" cy="98" r="5" fill="#4caf50"/><circle cx="178" cy="99" r="6" fill="#fff3d6"/>
        <path d="M130 70 q-8 -12 0 -24 q8 -12 0 -24 M160 66 q-8 -12 0 -24 q8 -12 0 -24 M190 70 q-8 -12 0 -24 q8 -12 0 -24" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>
        <rect x="228" y="40" width="5" height="90" rx="2" transform="rotate(25 230 85)" fill="#8b5a2b"/>
        <rect x="242" y="40" width="5" height="90" rx="2" transform="rotate(25 244 85)" fill="#8b5a2b"/>`;
    },
    bread(r) {
      const bg = pick(r, [["#f3e7e9", "#e3eeff"], ["#fdfcfb", "#e2d1c3"], ["#f5efe0", "#d9c3a5"]]);
      return `<defs>${grad("s", bg[0], bg[1])}${grad("b", "#e0a15e", "#a8642c")}</defs><rect width="320" height="180" fill="url(#s)"/>
        <rect x="0" y="130" width="320" height="50" fill="#b78b5c"/><rect x="0" y="130" width="320" height="4" fill="#9a7148"/>
        <ellipse cx="160" cy="134" rx="105" ry="8" fill="#000" opacity=".12"/>
        <path d="M70 132 Q60 70 160 66 Q260 70 250 132Z" fill="url(#b)"/>
        <path d="M110 90 q15 -10 30 0 M150 84 q15 -10 30 0 M190 90 q15 -10 30 0" stroke="#f7d9a8" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="40" cy="60" r="4" fill="#fff" opacity=".6"/><circle cx="280" cy="40" r="3" fill="#fff" opacity=".6"/>`;
    },
    beach(r) {
      const sky = pick(r, [["#8ec5fc", "#e0c3fc"], ["#89f7fe", "#66a6ff"], ["#fbc2eb", "#a6c1ee"]]);
      return `<defs>${grad("s", sky[0], sky[1])}${grad("w", "#2bc0e4", "#1a7fa8")}</defs><rect width="320" height="180" fill="url(#s)"/>
        <circle cx="${90 + r() * 40}" cy="70" r="26" fill="#fff6b7"/>
        <rect y="96" width="320" height="50" fill="url(#w)"/>
        <path d="M0 110 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="2" fill="none" opacity=".55"/>
        <path d="M0 125 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#fff" stroke-width="2" fill="none" opacity=".35"/>
        <path d="M0 140 Q160 120 320 142 L320 180 L0 180Z" fill="#f7deb0"/>
        <path d="M250 150 Q246 110 236 76" stroke="#7a5230" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M236 76 q-30 -6 -48 12 M236 76 q-24 -22 -50 -14 M236 76 q10 -28 36 -26 M236 76 q30 -4 44 16 M236 76 q-2 -30 12 -40" stroke="#2e8b57" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    },
    city(r) {
      const sky = pick(r, [["#355c7d", "#f67280"], ["#141e30", "#6a5acd"], ["#2c3e50", "#fd746c"]]);
      let b = "", x = 0;
      while (x < 320) {
        const w = 26 + r() * 30, h = 50 + r() * 90;
        b += `<rect x="${x.toFixed(1)}" y="${(180 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#1e2233"/>`;
        for (let wy = 180 - h + 8; wy < 172; wy += 12) for (let wx = x + 5; wx < x + w - 7; wx += 9) {
          if (r() < 0.45) b += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="4" height="6" fill="#ffd27a" opacity="${(0.6 + r() * 0.4).toFixed(2)}"/>`;
        }
        x += w + 3;
      }
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="180" fill="url(#s)"/>${stars(r, 18, 60)}
        <circle cx="260" cy="40" r="12" fill="#fde2c0" opacity=".9"/>${b}`;
    },
    music(r) {
      const bg = pick(r, [["#141e30", "#243b55"], ["#2b1055", "#7597de"], ["#1f1c2c", "#928dab"]]);
      const cols = pick(r, [["#a6edd3", "#7fd1ff"], ["#ff9a9e", "#fecfef"], ["#ffd36e", "#ff8a5c"]]);
      let bars = "";
      for (let i = 0; i < 18; i++) {
        const h = 14 + r() * 70;
        bars += `<rect x="${40 + i * 13.5}" y="${150 - h}" width="9" height="${h}" rx="4" fill="${i % 2 ? cols[0] : cols[1]}"/>`;
      }
      return `<defs>${grad("s", bg[0], bg[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <path d="M70 0 L20 180 L120 180Z M250 0 L200 180 L300 180Z" fill="#fff" opacity=".07"/>
        <path d="M160 0 L110 180 L210 180Z" fill="#fff" opacity=".05"/>${bars}
        <rect x="30" y="150" width="260" height="3" rx="1.5" fill="#fff" opacity=".3"/>`;
    },
    piano(r) {
      const bg = pick(r, [["#3e5151", "#decba4"], ["#2c3e50", "#4ca1af"], ["#414345", "#232526"]]);
      let keys = "", drops = "";
      for (let i = 0; i < 14; i++) keys += `<rect x="${20 + i * 20}" y="110" width="19" height="60" rx="2" fill="#f8f8f4"/>`;
      for (const i of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]) keys += `<rect x="${33 + i * 20}" y="110" width="12" height="36" rx="2" fill="#1d1d1d"/>`;
      for (let i = 0; i < 30; i++) {
        const x = r() * 320, y = r() * 100;
        drops += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-3 10" stroke="#fff" stroke-width="1.4" opacity=".45" stroke-linecap="round"/>`;
      }
      return `<defs>${grad("s", bg[0], bg[1])}</defs><rect width="320" height="180" fill="url(#s)"/>${drops}
        <rect x="14" y="104" width="292" height="72" rx="6" fill="#151515"/>${keys}`;
    },
    space(r) {
      const bg = pick(r, [["#0f0c29", "#302b63"], ["#000428", "#004e92"], ["#1a1a40", "#4b2a6b"]]);
      const pl = pick(r, [["#f6d365", "#fda085"], ["#a1c4fd", "#5d7be0"], ["#c2e59c", "#64b3f4"]]);
      return `<defs>${grad("s", bg[0], bg[1])}${grad("p", pl[0], pl[1])}</defs><rect width="320" height="180" fill="url(#s)"/>${stars(r, 70, 180)}
        <circle cx="170" cy="92" r="46" fill="url(#p)"/>
        <ellipse cx="170" cy="92" rx="82" ry="16" fill="none" stroke="#fff" stroke-width="4" opacity=".55" transform="rotate(-15 170 92)"/>
        <circle cx="${60 + r() * 30}" cy="${40 + r() * 20}" r="9" fill="#d7d7e0"/>
        <circle cx="270" cy="140" r="5" fill="#ffd27a"/>`;
    },
    pet(r) {
      const bg = pick(r, [["#ffecd2", "#fcb69f"], ["#d4fc79", "#96e6a1"], ["#e0c3fc", "#8ec5fc"]]);
      const fur = pick(r, ["#f2a65a", "#9a9a9a", "#3b3b3b", "#e6d3b3"]);
      const dog = r() < 0.5;
      const ears = dog
        ? `<ellipse cx="118" cy="82" rx="16" ry="34" fill="${fur}" transform="rotate(20 118 82)" opacity=".85"/><ellipse cx="202" cy="82" rx="16" ry="34" fill="${fur}" transform="rotate(-20 202 82)" opacity=".85"/>`
        : `<path d="M115 70 L125 28 L150 58Z M205 70 L195 28 L170 58Z" fill="${fur}"/><path d="M123 62 L128 40 L142 58Z M197 62 L192 40 L178 58Z" fill="#ffc2c2"/>`;
      return `<defs>${grad("s", bg[0], bg[1], false)}</defs><rect width="320" height="180" fill="url(#s)"/>
        <circle cx="50" cy="40" r="10" fill="#fff" opacity=".4"/><circle cx="280" cy="150" r="16" fill="#fff" opacity=".3"/>
        ${ears}<ellipse cx="160" cy="98" rx="52" ry="48" fill="${fur}"/>
        <ellipse cx="160" cy="116" rx="24" ry="18" fill="#fff" opacity=".85"/>
        <circle cx="140" cy="90" r="7" fill="#222"/><circle cx="180" cy="90" r="7" fill="#222"/>
        <circle cx="142" cy="88" r="2" fill="#fff"/><circle cx="182" cy="88" r="2" fill="#fff"/>
        <path d="M154 106 L166 106 L160 113Z" fill="#333"/>
        <path d="M160 113 q-6 8 -14 4 M160 113 q6 8 14 4" stroke="#333" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${dog ? "" : `<path d="M110 108 L80 102 M110 114 L80 116 M210 108 L240 102 M210 114 L240 116" stroke="#555" stroke-width="1.5"/>`}`;
    },
    game(r) {
      const bg = pick(r, [["#2b1055", "#7597de"], ["#0b486b", "#f56217"], ["#16222a", "#3a6073"]]);
      const block = pick(r, [["#5fbf6b", "#8b5a2b"], ["#a6edd3", "#3f7d6b"], ["#ffcf5c", "#b5651d"]]);
      let g = "";
      const S = 16;
      let h = 5 + Math.floor(r() * 3);
      for (let c = 0; c < 20; c++) {
        h = Math.max(2, Math.min(7, h + (r() < 0.33 ? -1 : r() < 0.5 ? 1 : 0)));
        for (let k = 0; k < h; k++) {
          g += `<rect x="${c * S}" y="${180 - (k + 1) * S}" width="${S - 1}" height="${S - 1}" fill="${k === h - 1 ? block[0] : block[1]}"/>`;
        }
        if (c === 6) g += `<rect x="${c * S + 3}" y="${180 - (h + 2) * S}" width="10" height="${2 * S}" fill="#ffd27a"/><rect x="${c * S + 1}" y="${180 - (h + 2) * S - 12}" width="14" height="12" fill="#f2c9a0"/>`;
      }
      return `<defs>${grad("s", bg[0], bg[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <rect x="40" y="30" width="44" height="14" fill="#fff" opacity=".8"/><rect x="52" y="20" width="22" height="12" fill="#fff" opacity=".8"/>
        <rect x="210" y="44" width="56" height="14" fill="#fff" opacity=".7"/><rect x="224" y="34" width="26" height="12" fill="#fff" opacity=".7"/>${g}`;
    },
    sports(r) {
      const g1 = pick(r, ["#3fa34d", "#2e8b57", "#4caf50"]);
      let stripes = "";
      for (let i = 0; i < 8; i++) stripes += `<rect x="${i * 40}" y="70" width="20" height="110" fill="#fff" opacity=".06"/>`;
      const sky = pick(r, [["#89f7fe", "#66a6ff"], ["#30cfd0", "#330867"], ["#fdfbfb", "#a1c4fd"]]);
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="70" fill="url(#s)"/>
        <rect y="58" width="320" height="14" fill="#3b3f58"/><rect y="70" width="320" height="110" fill="${g1}"/>${stripes}
        <path d="M20 170 L80 80 L240 80 L300 170Z" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
        <path d="M50 125 L270 125" stroke="#fff" stroke-width="2" opacity=".8"/>
        <ellipse cx="160" cy="125" rx="30" ry="10" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
        <g transform="translate(${150 + r() * 60} 148)"><circle r="15" fill="#fff"/><path d="M0 -6 L6 -2 L4 5 L-4 5 L-6 -2Z" fill="#2f2f45"/><path d="M0 -6 V-15 M6 -2 L14 -5 M4 5 L9 12 M-4 5 L-9 12 M-6 -2 L-14 -5" stroke="#2f2f45" stroke-width="1.5"/></g>`;
    },
    track(r) {
      const sky = pick(r, [["#ff9a8b", "#ff6a88"], ["#fbd786", "#f7797d"], ["#a1c4fd", "#c2e9fb"]]);
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <circle cx="240" cy="60" r="24" fill="#fff4c4" opacity=".9"/>
        <path d="M0 100 Q80 80 160 98 T320 92 L320 180 L0 180Z" fill="#7ea36b"/>
        <path d="M0 180 C80 150 120 120 320 110 L320 132 C140 140 110 160 60 180Z" fill="#c8553d"/>
        <path d="M30 180 C100 150 140 128 320 121" stroke="#fff" stroke-width="1.5" fill="none" stroke-dasharray="6 6"/>
        <g fill="#2f2f45"><circle cx="150" cy="96" r="7"/><path d="M146 104 L156 104 L160 126 L170 140 L164 143 L152 128 L142 142 L136 138 L146 122Z"/><path d="M147 108 L132 118 M156 108 L170 102" stroke="#2f2f45" stroke-width="5" stroke-linecap="round"/></g>`;
    },
    car(r) {
      const sky = pick(r, [["#ff9a8b", "#ff6a88"], ["#4b6cb7", "#182848"], ["#f7971e", "#ffd200"]]);
      const body = pick(r, ["#4f86c6", "#e94e3c", "#a6edd3", "#f4d35e", "#7d8597"]);
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <circle cx="70" cy="70" r="22" fill="#fff3c4" opacity=".85"/>
        <path d="M0 110 L70 80 L140 104 L210 72 L320 108 L320 180 L0 180Z" fill="#40375c" opacity=".7"/>
        <path d="M0 150 L320 120 L320 180 L0 180Z" fill="#2f2f3a"/>
        <path d="M30 160 L70 156 M110 152 L150 148 M190 144 L230 140 M270 136 L310 132" stroke="#ffd27a" stroke-width="3"/>
        <g transform="translate(150 98) rotate(-5)"><path d="M0 30 L8 14 Q14 4 30 4 L74 4 Q88 4 96 16 L116 20 Q126 22 126 32 L126 40 L0 40Z" fill="${body}"/>
        <path d="M14 16 Q18 8 30 8 L50 8 L50 18Z M56 8 L74 8 Q84 8 90 18 L56 18Z" fill="#cfe8ff" opacity=".85"/>
        <circle cx="26" cy="40" r="11" fill="#1c1c1c"/><circle cx="26" cy="40" r="4" fill="#bbb"/>
        <circle cx="100" cy="40" r="11" fill="#1c1c1c"/><circle cx="100" cy="40" r="4" fill="#bbb"/></g>`;
    },
    wood(r) {
      const tone = pick(r, [["#e6c79c", "#c9a06a"], ["#d9b48f", "#a9744f"], ["#efd9b4", "#c8a27c"]]);
      let planks = "";
      for (let i = 0; i < 6; i++) planks += `<rect y="${i * 30}" width="320" height="29" fill="${i % 2 ? tone[0] : tone[1]}"/><path d="M0 ${i * 30 + 12} q80 ${r() * 8 - 4} 160 0 t160 0" stroke="#8b5e34" stroke-width="1" fill="none" opacity=".3"/>`;
      return `${planks}
        <g fill="#6b4226"><rect x="120" y="50" width="12" height="110" rx="2"/><rect x="190" y="50" width="12" height="110" rx="2"/>
        <rect x="114" y="100" width="94" height="12" rx="3"/><rect x="120" y="50" width="82" height="10" rx="3"/><rect x="120" y="70" width="82" height="8" rx="3"/>
        <rect x="114" y="112" width="10" height="48"/><rect x="198" y="112" width="10" height="48"/></g>
        <g transform="translate(240 110) rotate(-30)"><rect x="0" y="0" width="8" height="48" rx="3" fill="#8b5a2b"/><rect x="-12" y="-8" width="32" height="12" rx="3" fill="#555"/></g>`;
    },
    room(r) {
      const wall = pick(r, ["#f3e9dc", "#e8f0ea", "#f6e7ea"]);
      return `<rect width="320" height="180" fill="${wall}"/><rect y="138" width="320" height="42" fill="#c8a27c"/>
        <rect x="30" y="30" width="80" height="60" rx="4" fill="#bfe3f5"/><path d="M70 30 V90 M30 60 H110" stroke="#fff" stroke-width="4"/>
        <rect x="150" y="94" width="130" height="44" rx="10" fill="#7fb3a3"/><rect x="156" y="76" width="118" height="30" rx="10" fill="#93c4b4"/>
        <rect x="170" y="80" width="26" height="20" rx="5" fill="#f4d35e"/><rect x="236" y="80" width="26" height="20" rx="5" fill="#f28c8c"/>
        <path d="M60 138 L60 116 M48 116 L72 116 L66 100 L54 100Z" stroke="#6b4226" stroke-width="3" fill="#ffd27a"/>
        <path d="M296 138 q-6 -20 0 -30 q6 10 0 30" fill="#4c9a6a"/><rect x="288" y="126" width="16" height="14" fill="#b5651d"/>`;
    },
    garden(r) {
      const sky = pick(r, [["#e0f7d4", "#b6e3a8"], ["#fdfbfb", "#c8e6c9"], ["#fff1d0", "#c5e8b7"]]);
      let leaves = "";
      for (let i = 0; i < 5; i++) {
        const x = 50 + i * 55;
        leaves += `<rect x="${x - 18}" y="128" width="36" height="34" rx="4" fill="#c0703d"/><rect x="${x - 21}" y="124" width="42" height="8" rx="3" fill="#a85c2e"/>
          <path d="M${x} 124 q-18 -24 -4 -46 q12 18 4 46 M${x} 124 q18 -20 8 -40 q-14 14 -8 40" fill="${pick(r, ["#4caf50", "#66bb6a", "#2e7d32", "#8bc34a"])}"/>`;
        if (r() < 0.5) leaves += `<circle cx="${x + 8}" cy="${92 + r() * 10}" r="5" fill="#e94e3c"/>`;
      }
      return `<defs>${grad("s", sky[0], sky[1])}</defs><rect width="320" height="180" fill="url(#s)"/>
        <circle cx="270" cy="34" r="16" fill="#fff6b7"/><rect y="160" width="320" height="20" fill="#8d6e63"/>${leaves}`;
    },
    study(r) {
      const bg = pick(r, [["#fceabb", "#f8b500"], ["#e0eafc", "#cfdef3"], ["#f5efe0", "#e6d6b8"]]);
      return `<defs>${grad("s", bg[0], bg[1])}<radialGradient id="l"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient></defs>
        <rect width="320" height="180" fill="url(#s)"/><rect y="130" width="320" height="50" fill="#8b5e34"/>
        <circle cx="96" cy="100" r="70" fill="url(#l)"/>
        <path d="M70 130 L80 128 L80 60 L120 40" stroke="#333" stroke-width="5" fill="none"/><path d="M104 36 L140 52 L126 66Z" fill="#333"/>
        <rect x="150" y="108" width="110" height="10" fill="#e94e3c"/><rect x="156" y="98" width="100" height="10" fill="#4f86c6"/><rect x="146" y="118" width="116" height="12" fill="#f4d35e"/>
        <rect x="190" y="70" width="70" height="28" rx="2" fill="#fff"/><path d="M225 70 V98" stroke="#ddd"/><path d="M196 78 h22 M196 84 h22 M196 90 h16 M231 78 h22 M231 84 h22" stroke="#bbb" stroke-width="2"/>`;
    },
    chat(r) {
      const bg = pick(r, [["#a6edd3", "#7fd1ff"], ["#fbc2eb", "#a6c1ee"], ["#fddb92", "#d1fdff"]]);
      return `<defs>${grad("s", bg[0], bg[1], false)}</defs><rect width="320" height="180" fill="url(#s)"/>
        <rect x="40" y="26" width="150" height="34" rx="17" fill="#fff"/><circle cx="70" cy="43" r="4" fill="#bbb"/><circle cx="85" cy="43" r="4" fill="#bbb"/><circle cx="100" cy="43" r="4" fill="#bbb"/>
        <rect x="130" y="72" width="150" height="34" rx="17" fill="#2f2f45"/><rect x="148" y="86" width="90" height="6" rx="3" fill="#fff" opacity=".8"/>
        <rect x="40" y="118" width="120" height="34" rx="17" fill="#fff"/><rect x="58" y="132" width="70" height="6" rx="3" fill="#888"/>
        <text x="220" y="158" font-size="34" font-family="sans-serif">😂</text>`;
    },
  };

  // ---- 채널 (모두 지어낸 이름) ----
  const CH = [
    ["Pinecone Trails", "솔방울 트레일"], ["Little Kitchen Lab", "작은부엌 연구소"], ["Slow Rails", "느린 기차 여행"],
    ["Island Notes", "섬 노트"], ["Rainy Keys", "비 오는 건반"], ["Rooftop Sessions", "옥상 세션"],
    ["Curious Cosmos", "궁금한 우주"], ["Tinker Bench", "뚝딱 작업대"], ["Whisker Days", "수염이네 하루"],
    ["Paw Diaries", "멍멍 일기"], ["Block by Block", "블록 바이 블록"], ["Puzzle Run", "퍼즐런"],
    ["Sunday League TV", "일요 리그 TV"], ["Mile by Mile", "한 걸음씩 러닝"], ["Garage Revival", "차고 복원소"],
    ["Wood & Hands", "나무와 손"], ["Balcony Garden", "베란다 정원"], ["Everyday English", "매일 영어 한 스푼"],
    ["Mind Notes", "마음 노트"], ["Group Chat Show", "단톡방 극장"], ["Song Quiz Club", "노래 퀴즈 클럽"],
    ["Country Mornings", "시골 아침"], ["Cabin Life", "오두막 살이"], ["Night Market Walks", "밤시장 산책"],
    ["Wave School", "파도 학교"], ["Home Bakery", "집빵 공방"], ["Volt Road Trips", "전기차 로드트립"],
    ["Paper Robot Studio", "종이로봇 스튜디오"],
  ];
  const AVATAR = [["#a6edd3", "#3f7d6b"], ["#ffd36e", "#b5651d"], ["#9ad0ff", "#2d5d9f"], ["#ffb3c1", "#a33b5c"], ["#c7b8ff", "#5a3fa0"], ["#b9e6a0", "#3d7a2a"]];
  function avatar(i, name) {
    const [a, b] = AVATAR[i % AVATAR.length];
    const ch = [...name][0];
    return svgUri(`<defs>${grad("a", a, b)}</defs><rect width="88" height="88" rx="44" fill="url(#a)"/>
      <text x="44" y="57" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="36" fill="#fff">${ch}</text>`, 88, 88);
  }

  // ---- 영상 (모두 지어낸 제목) : [그림, 카테고리, 길이(초), 채널 번호, 영어, 한국어, 검색 단어] ----
  const V = [
    ["snow", "19", 1424, 22, "Winter camping in a snowy forest with a tiny wood stove", "작은 화목난로 하나로 버틴 눈 숲 동계 캠핑", "camping winter"],
    ["camping", "19", 1985, 0, "3 days of solo camping by a quiet mountain lake", "조용한 산속 호숫가에서 3일 솔로 캠핑", "camping"],
    ["camping", "22", 1260, 0, "Car camping in the rain: a cozy night in the back seat", "비 오는 날 차박, 뒷좌석에서 보낸 아늑한 밤", "camping 차박"],
    ["cooking", "26", 812, 1, "I cooked 10 street food recipes at home", "길거리 음식 10가지를 집에서 만들어 봤어요", "cooking recipe"],
    ["cooking", "26", 455, 1, "The easiest 15-minute noodle recipe", "15분이면 끝나는 초간단 국수 레시피", "noodle recipe 국수"],
    ["bread", "26", 1102, 25, "Baking bread from scratch every day for a week", "일주일 동안 매일 빵 처음부터 굽기", "bread baking"],
    ["beach", "19", 1748, 2, "A slow train journey along the coast", "해안선을 따라 달리는 느린 기차 여행", "travel train"],
    ["beach", "19", 1333, 3, "48 hours on a tiny island with no cars", "자동차가 없는 작은 섬에서 보낸 48시간", "travel island"],
    ["city", "22", 917, 23, "Night walk through a busy city market", "북적이는 밤시장 골목 따라 걷기", "market 시장"],
    ["piano", "10", 3610, 4, "Rainy day piano for studying (1 hour)", "공부할 때 듣는 비 오는 날 피아노 1시간", "piano music"],
    ["music", "10", 734, 5, "Our band played a rooftop show at sunset", "노을 지는 옥상에서 밴드 라이브", "music concert 라이브"],
    ["music", "24", 506, 20, "Making a song using only kitchen sounds", "주방 소리만으로 노래 만들기", "music song 노래"],
    ["space", "28", 962, 6, "How do we know how old the universe is?", "우주의 나이는 어떻게 알 수 있을까?", "science space 우주"],
    ["study", "28", 1180, 7, "I built a weather station from old phone parts", "안 쓰는 휴대폰 부품으로 날씨 측정기 만들기", "science diy 만들기"],
    ["space", "27", 688, 6, "What happens to your body in space", "우주에 가면 몸에 생기는 일", "science space"],
    ["pet", "15", 402, 8, "My cat learned to open every door in the house", "집 안의 모든 문을 여는 법을 배운 고양이", "cat 고양이"],
    ["pet", "15", 618, 9, "A rescue puppy sees snow for the first time", "구조된 강아지가 처음 눈을 본 날", "puppy dog 강아지"],
    ["game", "20", 2410, 10, "Building an entire city in 100 days", "100일 동안 도시 하나를 통째로 짓기", "gaming 게임"],
    ["game", "20", 1520, 11, "Speedrunning a puzzle game with my eyes closed", "눈 감고 퍼즐 게임 스피드런", "gaming puzzle 게임"],
    ["game", "20", 1866, 10, "We found every hidden ending", "숨겨진 엔딩을 전부 찾아봤습니다", "gaming 게임"],
    ["sports", "17", 845, 12, "Amateur league final: a last-minute winner", "동네 리그 결승, 종료 직전 결승골", "football soccer 축구"],
    ["track", "17", 1095, 13, "I trained like a marathon runner for 30 days", "30일 동안 마라토너처럼 훈련해 봤다", "running marathon 마라톤"],
    ["beach", "17", 772, 24, "Learning to surf in one week", "일주일 만에 서핑 배우기", "surfing 서핑"],
    ["car", "2", 2190, 14, "Restoring a rusty 30-year-old pickup truck", "녹슨 30년 된 트럭 되살리기", "car truck 자동차"],
    ["car", "2", 1640, 26, "Electric car road trip: 1,000 km in winter", "전기차로 겨울 1,000km 장거리 여행", "car travel 자동차"],
    ["room", "26", 980, 7, "Turning a tiny studio into a cozy home", "작은 원룸을 아늑한 집으로 바꾸기", "interior 인테리어"],
    ["wood", "26", 1415, 15, "I made a wooden chair with hand tools only", "손 공구만으로 나무 의자 만들기", "woodworking diy 목공"],
    ["garden", "26", 742, 16, "Growing vegetables on a small balcony", "작은 베란다에서 채소 키우기", "garden plant 텃밭"],
    ["study", "27", 1326, 17, "Learn 100 everyday English phrases", "일상 영어 표현 100개 익히기", "english study 영어"],
    ["study", "27", 655, 18, "Why some memories last forever", "어떤 기억은 왜 평생 남을까", "study 공부"],
    ["chat", "23", 388, 19, "When your group chat tries to plan a trip", "단톡방에서 여행 계획 세울 때 특징", "comedy 상황극"],
    ["music", "24", 920, 20, "Guess the song in 3 seconds challenge", "3초 만에 노래 맞히기 챌린지", "music challenge 챌린지"],
    ["cooking", "24", 1508, 1, "Strangers cook dinner together", "처음 만난 사람들이 함께 차리는 저녁", "cooking 요리"],
    ["garden", "22", 870, 21, "A quiet morning routine in the countryside", "시골에서 보내는 조용한 아침 루틴", "village 시골"],
    ["snow", "22", 1290, 22, "We moved into a cabin in the mountains", "산속 오두막으로 이사했어요", "cabin 시골"],
    ["space", "1", 540, 27, "A short animated film about a lost little robot", "길 잃은 작은 로봇 이야기, 단편 애니메이션", "animation 애니"],
    ["city", "1", 611, 27, "City lights: a two-minute animated short", "도시의 불빛, 2분짜리 단편 애니메이션", "animation 애니"],
    ["cooking", "19", 1222, 23, "Eating my way through a night food market", "야시장 먹거리 하나씩 다 먹어 보기", "food market 먹방"],
    ["pet", "15", 515, 8, "My two cats meet the new kitten", "고양이 두 마리가 아기 고양이를 처음 만났어요", "cat kitten 고양이"],
    ["track", "17", 690, 13, "Couch to 5K: my first race", "운동 초보의 첫 5km 달리기 대회", "running 러닝"],
    ["bread", "26", 433, 25, "3 easy breakfast breads, no mixer needed", "반죽기 없이 만드는 쉬운 아침 빵 3가지", "bread 빵"],
    ["chat", "23", 352, 19, "Every friend group has these 5 people", "친구 모임에 꼭 있는 5가지 유형", "comedy 코미디"],
  ];

  const DAY = 864e5;
  const now = Date.now();
  const collectedAtUtc = new Date(Math.floor((now - 40 * 60e3) / 36e5) * 36e5).toISOString().replace(/\.\d+Z$/, "Z");
  const KO_CATS = { 1: "영화/애니메이션", 2: "자동차", 10: "음악", 15: "반려동물/동물", 17: "스포츠", 19: "여행/이벤트", 20: "게임",
    22: "인물/블로그", 23: "코미디", 24: "엔터테인먼트", 26: "노하우/스타일", 27: "교육", 28: "과학기술" };
  const BUCKETS = ["3~10분", "10분 이상"];
  const index = {
    collectedAt: collectedAtUtc, collectedAtUtc,
    groups: [{ id: "kr", name: "한국" }, { id: "us", name: "미국" }, { id: "eu", name: "유럽" }],
    categories: KO_CATS, buckets: BUCKETS, target: 100,
  };

  const thumbCache = new Map();
  function thumb(i, region) {
    const key = i + "|" + region;
    if (!thumbCache.has(key)) thumbCache.set(key, svgUri(SCENES[V[i][0]](rng("t" + key))));
    return thumbCache.get(key);
  }

  function group(region, lang) {
    const ko = lang === "ko";
    const r = rng("region-" + region);
    // 지역마다 순위가 다르게 섞어요
    const order = V.map((_, i) => i).sort(() => r() - 0.5);
    const top = { kr: 2.6e6, us: 4.1e6, eu: 1.9e6 }[region] || 3e6;
    const videos = order.map((i, rank) => {
      const [, cat, seconds, ch, en, kr, kw] = V[i];
      const trend = Math.round(top * Math.pow(0.86, rank) * (0.9 + r() * 0.2));
      const isNew = rank > 1 && r() < 0.12;
      const daysAgo = rank < 30 ? r() * 6.5 : 7 + r() * 20;
      return {
        id: `demo-${region}-${i}`, cat, bucket: seconds < 600 ? BUCKETS[0] : BUCKETS[1],
        title: ko ? kr : en, channelId: `demo-ch-${region}-${ch}`, channel: ko ? CH[ch][1] : CH[ch][0],
        seconds, views: Math.round(trend * (1.4 + r() * 2.2)), likes: 0,
        published: new Date(now - daysAgo * DAY).toISOString(),
        trend, measured: rank < 18 && r() < 0.85,
        prev: isNew ? null : Math.round(trend * (0.7 + r() * 0.6)), prevViews: null, isNew,
        kw, thumb: thumb(i, region),
      };
    });
    const channels = {};
    for (const v of videos) {
      if (channels[v.channelId]) continue;
      const ch = Number(v.channelId.split("-").pop());
      const subs = Math.round(Math.pow(10, 4.9 + r() * 1.7));
      channels[v.channelId] = {
        title: ko ? CH[ch][1] : CH[ch][0], thumb: avatar(ch, ko ? CH[ch][1] : CH[ch][0]),
        subs, subsGain: r() < 0.85 ? Math.round(subs * (0.002 + r() * 0.02)) : null,
      };
    }
    return { videos, channels };
  }

  // 찜 탭에 미리 넣어 둘 영상 4개
  function saved(region, lang) {
    const g = group(region, lang);
    return [3, 0, 15, 9].map((i) => g.videos.find((v) => v.id === `demo-${region}-${i}`))
      .map((v, k) => Object.assign({}, v, { g: region, trend: null, savedAt: now - k * 36e5 }));
  }

  return { index: () => index, group, saved };
})();
