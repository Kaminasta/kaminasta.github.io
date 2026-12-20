// Сайт СТМ: мобильное меню, вкладки, слайдер, проверка форм, чат-бот, проявление блоков при прокрутке.
document.documentElement.classList.remove("no-js");

document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();
  initTabs();
  document.querySelectorAll("[data-slider]").forEach(initSlider);
  document.querySelectorAll("form[data-validate]").forEach(initForm);
  initChat();
  initReveal();
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
});

function initMobileMenu() {
  const burger = document.querySelector(".burger");
  const menu = document.getElementById("mobile-nav");
  if (!burger || !menu) return;

  const toggle = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    menu.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  };

  burger.addEventListener("click", () => toggle(burger.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); burger.focus(); }
  });
  // при повороте планшета в альбомную ориентацию меню исчезает из вёрстки, поэтому закрываем его
  window.matchMedia("(min-width: 1200px)").addEventListener("change", (e) => { if (e.matches) toggle(false); });
}

// Вкладки по шаблону WAI-ARIA Tabs: стрелки влево и вправо переключают вкладку
function initTabs() {
  document.querySelectorAll("[role=tablist]").forEach((list) => {
    const tabs = [...list.querySelectorAll("[role=tab]")];
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (e) => {
        const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!dir) return;
        const next = tabs[(i + dir + tabs.length) % tabs.length];
        select(next);
        next.focus();
      });
    });
  });
}

// Слайдер листается только по действию пользователя: кнопки, точки, стрелки клавиатуры, свайп
function initSlider(root) {
  const track = root.querySelector(".slides");
  const slides = [...root.querySelectorAll(".slide")];
  const dotsBox = root.querySelector(".dots");
  let index = 0;

  const dots = slides.map((_, i) => {
    const b = document.createElement("button");
    b.className = "dot";
    b.type = "button";
    b.setAttribute("aria-label", `Слайд ${i + 1} из ${slides.length}`);
    b.addEventListener("click", () => go(i));
    dotsBox.append(b);
    return b;
  });

  function go(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, n) => d.setAttribute("aria-current", String(n === index)));
    slides.forEach((s, n) => s.setAttribute("aria-hidden", String(n !== index)));
  }

  root.querySelector(".prev").addEventListener("click", () => go(index - 1));
  root.querySelector(".next").addEventListener("click", () => go(index + 1));
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(index - 1);
    if (e.key === "ArrowRight") go(index + 1);
  });

  let x0 = null;
  root.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  root.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  go(0);
}

const RULES = {
  name: (v) => v.trim().length >= 2 || "Укажите имя, не короче 2 символов",
  contact: (v) => {
    const s = v.trim();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
    const phone = /^[\d\s()+-]+$/.test(s) && s.replace(/\D/g, "").length >= 10;
    return email || phone || "Введите телефон (не меньше 10 цифр) или email";
  },
  agree: (_, el) => el.checked || "Нужно согласие на обработку персональных данных",
};

// Серверного обработчика у статического сайта нет, поэтому заявка уходит письмом:
// после проверки полей открывается почтовая программа с заполненным письмом на info@techmsys.ru.
function initForm(form) {
  const validate = (el) => {
    const res = RULES[el.dataset.rule](el.value, el);
    const box = el.closest(".field, .agree");
    const ok = res === true;
    box.classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", String(!ok));
    box.querySelector(".error").textContent = ok ? "" : res;
    return ok;
  };

  form.querySelectorAll("[data-rule]").forEach((el) => {
    el.addEventListener("blur", () => validate(el));
    el.addEventListener("input", () => { if (el.closest(".invalid")) validate(el); });
    el.addEventListener("change", () => validate(el));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll("[data-rule]")].filter((el) => !validate(el));
    if (bad.length) { bad[0].focus(); return; }

    const data = new FormData(form);
    const lines = [
      `Имя: ${data.get("name")}`,
      `Контакт: ${data.get("contact")}`,
      data.get("company") && `Компания: ${data.get("company")}`,
      data.get("topic") && `Направление: ${data.get("topic")}`,
      data.get("message") && `Задача: ${data.get("message")}`,
      `Страница: ${document.title}`,
    ].filter(Boolean);
    const subject = `Заявка с сайта: ${form.dataset.topic || "обращение"}`;
    window.location.href = `mailto:info@techmsys.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;

    const status = form.querySelector(".form-status");
    status.textContent = "Открываем почтовую программу с готовым письмом. Если она не открылась, напишите на info@techmsys.ru или позвоните +7 (917) 431-86-38.";
    status.classList.add("ok");
  });
}

// Чат-бот отвечает по ключевым словам. Все ответы взяты с сайта компании techmsys.ru.
const BOT = [
  { keys: ["мобиконд", "обход", "nfc", "qr", "дефект"],
    answer: 'Мобиконд: комплекс для мобильных обходов. Приложение обходчика, веб-интерфейс руководителя и база данных на вашей инфраструктуре. Он в реестре российского ПО, запись №23985. <a href="mobikond.html">Страница Мобиконда</a>' },
  { keys: ["тренаж", "vr", "охран", "отипб", "обучен"],
    answer: 'Делаем 3D и VR-тренажёры по промышленной безопасности и охране труда. Без лицензионных платежей, ставятся на любое число устройств. Стоимость от 0,8 млн ₽. <a href="trainers.html">Страница тренажёров</a>' },
  { keys: ["жк", "застрой", "квартир", "дом", "планиров"],
    answer: 'Интерактивная 3D-модель жилого комплекса позволяет начать продажи ещё на этапе котлована: прогулка по дому, варианты ремонта. От 0,8 млн ₽. <a href="zhk.html">Страница 3D-моделей</a>' },
  { keys: ["цен", "стоим", "сколько", "бюджет"],
    answer: 'На сайте указаны цены 3D/VR-тренажёров и 3D-моделей ЖК: от 0,8 млн ₽. Стоимость Мобиконда и разработки сообщат по запросу: <a href="contacts.html#form">оставить заявку</a>.' },
  { keys: ["разработ", "сайт", "приложен", "асу", "заказ"],
    answer: 'Заказная разработка: ПО для АСУ ТП, веб-приложения, приложения для Android. Языки: C++, .NET, Python, JS/TS, PHP, Unity. <a href="development.html">Страница разработки</a>' },
  { keys: ["адрес", "где", "офис", "контакт", "телефон", "почт"],
    answer: 'Офис: Уфа, Верхнеторговая пл., 4 (Гостиный двор), офис 618. Телефон <a href="tel:+79174318638">+7 (917) 431-86-38</a>, почта <a href="mailto:info@techmsys.ru">info@techmsys.ru</a>.' },
  { keys: ["ваканс", "работ", "стаж", "карьер", "практик"],
    answer: 'Компания обучает выпускников технических вузов. Чтобы узнать о вакансиях, напишите через <a href="contacts.html#form">форму заявки</a>, выбрав направление «Карьера».' },
  { keys: ["привет", "здравств", "добрый"],
    answer: "Здравствуйте! Выберите тему ниже или напишите вопрос." },
];
const QUICK = ["Мобиконд", "VR-тренажёры", "3D для ЖК", "Цены", "Контакты"];

function initChat() {
  const toggle = document.querySelector(".chat-toggle");
  const chat = document.getElementById("chat");
  if (!toggle || !chat) return;
  const log = chat.querySelector(".chat-log");
  const form = chat.querySelector(".chat-form");
  const input = form.querySelector("input");
  const quick = chat.querySelector(".quick");
  let started = false;

  const add = (content, who) => {
    const m = document.createElement("div");
    m.className = `msg ${who}`;
    if (who === "user") m.textContent = content; else m.innerHTML = content;
    log.append(m);
    log.scrollTop = log.scrollHeight;
    return m;
  };
  const reply = (text) => {
    const t = text.toLowerCase();
    const hit = BOT.find((r) => r.keys.some((k) => t.includes(k)));
    const typing = add("Помощник печатает…", "bot typing");
    setTimeout(() => {
      typing.remove();
      add(hit ? hit.answer :
        'На этот вопрос ответит специалист. Оставьте контакт в <a href="contacts.html#form">форме заявки</a> или позвоните: <a href="tel:+79174318638">+7 (917) 431-86-38</a>.', "bot");
    }, 500);
  };
  const ask = (text) => { if (!text.trim()) return; add(text, "user"); reply(text); };

  const open = (state) => {
    chat.classList.toggle("open", state);
    toggle.setAttribute("aria-expanded", String(state));
    toggle.setAttribute("aria-label", state ? "Закрыть чат" : "Открыть чат с помощником");
    if (state && !started) {
      started = true;
      add("Здравствуйте! Я автоматический помощник СТМ: расскажу о продуктах, ценах и контактах.", "bot");
    }
    if (state) input.focus();
  };

  QUICK.forEach((q) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = q;
    b.addEventListener("click", () => ask(q));
    quick.append(b);
  });

  toggle.addEventListener("click", () => open(!chat.classList.contains("open")));
  chat.querySelector(".chat-close").addEventListener("click", () => { open(false); toggle.focus(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && chat.classList.contains("open")) { open(false); toggle.focus(); }
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); input.value = ""; });
}

function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("visible")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}
