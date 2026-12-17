"use strict";
const $ = (id) => document.getElementById(id);
const icon = (name) =>
  '<svg class="i" aria-hidden="true"><use href="icons.svg#' +
  name +
  '"></use></svg>';
const circle = (name, cls = "") =>
  '<span class="circle ' + cls + '">' + icon(name) + "</span>";
let lang = "en";
const t = (en, ru) => (lang === "en" ? en : ru);
const people = [
  ["AM", "Aida M.", "Айда М.", "Sister", "Сестра"],
  ["TK", "Timur K.", "Тимур К.", "Friend", "Друг"],
  ["AN", "Amina N.", "Амина Н.", "Mother", "Мама"],
  ["DA", "Daniyar A.", "Данияр А.", "Brother", "Брат"],
];
const names = (i) => t(people[i][1], people[i][2]);
let selected = [0, 1],
  phase = "idle",
  countdown,
  deadline,
  source,
  snapshot;
let routeRecipients = [],
  running = false,
  step = 0,
  timer,
  toastTimer;
function toast(msg) {
  clearTimeout(toastTimer);
  $("toast").textContent = msg;
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 2800);
}
function button(id, label, glyph, visible = false) {
  const b = $(id);
  b.title = label;
  b.setAttribute("aria-label", label);
  b.innerHTML = icon(glyph) + (visible ? "<span>" + label + "</span>" : "");
}
function showModal(title, content) {
  $("modal").innerHTML =
    '<div class="row"><h2 id="dialogTitle">' +
    title +
    '</h2><button id="close"></button></div>' +
    content;
  button("close", t("Close", "Закрыть"), "x");
  $("close").onclick = () => $("modal").close();
  $("modal").showModal();
}
$("help").onclick = () => {
  const steps = [
    [
      t("1. Select contacts", "1. Выбери контакты"),
      t(
        "Use Edit to choose one or more fictional recipients.",
        "Нажми «Изменить» и выбери одного или нескольких вымышленных получателей.",
      ),
    ],
    [
      t("2. Try an alert", "2. Проверь сигнал SOS"),
      t(
        "Tap SOS or simulate the wearable button. Cancel within three seconds or see a sample SMS with coordinates. Choose “I’m safe” to end the alert.",
        "Нажми SOS или имитируй нажатие кнопки устройства. За три секунды можно отменить сигнал. Затем появится пример SMS с координатами. Нажми «Я в безопасности», чтобы завершить тревогу.",
      ),
    ],
    [
      t("3. Follow the route", "3. Следи за маршрутом"),
      t(
        "Start tracking on the map. Each second advances the simulated walk by one point. Open the SMS preview for the latest location.",
        "Запусти трекинг на карте. Каждую секунду маршрут продвигается на одну точку. В предпросмотре SMS видно последнее местоположение.",
      ),
    ],
  ];
  showModal(
    t("How it works", "Как это работает"),
    "<p>" +
      disclaimer() +
      "</p>" +
      steps.map(([h, p]) => "<h3>" + h + "</h3><p>" + p + "</p>").join("") +
      '<button class="solid" id="ok">' +
      t("Try it", "Попробовать") +
      "</button>",
  );
  $("ok").onclick = () => $("modal").close();
};
function person(i, edit) {
  const p = people[i];
  return (
    '<span class="circle c' +
    i +
    '">' +
    p[0] +
    "</span><span>" +
    names(i) +
    "<small>" +
    t(p[3], p[4]) +
    "</small></span>" +
    icon(edit ? "circle-check" : "message-square")
  );
}
function contacts() {
  $("contacts").innerHTML =
    '<div class="row"><h2>' +
    t("Trusted contacts", "Доверенные контакты") +
    '</h2><button class="link" id="edit">' +
    t("Edit", "Изменить") +
    "</button></div>" +
    selected
      .map((i) => '<div class="person">' + person(i, false) + "</div>")
      .join("");
  $("edit").disabled = ["count", "alert"].includes(phase) || running;
  $("edit").onclick = () => {
    const draft = new Set(selected);
    showModal(
      t("Trusted contacts", "Доверенные контакты"),
      "<p>" +
        t(
          "Choose at least one sample contact for alerts and location updates.",
          "Выбери хотя бы один тестовый контакт для оповещений и геолокации.",
        ) +
        "</p>" +
        people
          .map(
            (p, i) =>
              '<button class="person choice" aria-pressed="' +
              draft.has(i) +
              '">' +
              person(i, true) +
              "</button>",
          )
          .join("") +
        '<button id="save" class="solid">' +
        t("Save contacts", "Сохранить") +
        "</button>",
    );
    document.querySelectorAll(".choice").forEach(
      (b, i) =>
        (b.onclick = () => {
          if (draft.has(i)) draft.delete(i);
          else draft.add(i);
          b.setAttribute("aria-pressed", draft.has(i));
          $("save").disabled = !draft.size;
        }),
    );
    $("save").onclick = () => {
      selected = [...draft].sort();
      $("modal").close();
      contacts();
      toast(t("Demo contacts updated", "Контакты обновлены"));
    };
  };
}
function headline(h, p) {
  return "<div><h1>" + h + "</h1><p>" + p + "</p></div>";
}
function bubble(data, alert) {
  const msg = alert
    ? t(
        "SOS! I need help. My location",
        "SOS! Мне нужна помощь. Моя геопозиция",
      )
    : t("Location update", "Обновление геопозиции") +
      " · " +
      data.distance +
      " " +
      t("m", "м");
  return (
    '<div class="bubble"><small>' +
    t("SMS preview", "Пример SMS") +
    " → " +
    data.to.map(names).join(", ") +
    "</small>" +
    msg +
    "<br><span>https://maps.google.com/?q=" +
    data.coords +
    "</span></div>"
  );
}
function startAlert(type) {
  source = type;
  phase = "count";
  deadline = Date.now() + 3000;
  safety();
  countdown = setInterval(() => {
    const remaining = Math.ceil((deadline - Date.now()) / 1000);
    if (remaining <= 0) confirmAlert();
    else $("seconds").textContent = remaining;
  }, 100);
}
function confirmAlert() {
  clearInterval(countdown);
  phase = "alert";
  snapshot = sample();
  safety();
}
function safety() {
  const panel = $("safety");
  $("map").classList.toggle("alert", phase === "alert");
  $("pin").querySelector("b").textContent =
    phase === "alert"
      ? t("SOS active", "Сигнал SOS")
      : t("You are here", "Вы здесь");
  contacts();
  if (phase === "idle") {
    panel.innerHTML =
      headline(
        t("Emergency SOS", "Экстренный SOS"),
        t(
          "Tap to alert your trusted contacts",
          "Нажми, чтобы оповестить близких",
        ),
      ) +
      '<div class="rings"><button class="sos" id="sos">SOS</button></div><button class="outline" id="device">' +
      icon("bluetooth") +
      t("Simulate device button", "Имитировать кнопку устройства") +
      "</button>";
    $("sos").onclick = () => startAlert("screen");
    $("device").onclick = () => startAlert("device");
  } else if (phase === "count") {
    panel.innerHTML =
      headline(
        t("SOS countdown", "Обратный отсчёт"),
        source === "device"
          ? t("Simulated Bluetooth trigger", "Имитация сигнала Bluetooth")
          : t("Preparing a demo alert", "Подготовка тестового сигнала"),
      ) +
      '<div class="rings"><div class="sos" id="seconds">3</div></div><div class="line"><button id="cancel" class="solid">' +
      t("Cancel", "Отменить") +
      '</button><button id="now" class="danger">' +
      t("Alert now", "Сразу SOS") +
      "</button></div>";
    $("cancel").onclick = () => {
      clearInterval(countdown);
      phase = "idle";
      safety();
      toast(t("SOS cancelled", "Сигнал отменён"));
    };
    $("now").onclick = confirmAlert;
    $("cancel").focus({ preventScroll: true });
  } else if (phase === "alert") {
    panel.innerHTML =
      '<div class="summary">' +
      circle("bell-ring") +
      headline(
        t("SOS active", "Сигнал SOS активен"),
        t(
          "Simulation only. No messages sent.",
          "Демо. Сообщения не отправлены.",
        ),
      ) +
      bubble(snapshot, true) +
      '<button id="safe" class="solid">' +
      icon("shield-check") +
      t("I’m safe", "Я в безопасности") +
      "</button></div>";
    $("safe").onclick = () => {
      phase = "safe";
      stop();
      safety();
    };
  } else {
    panel.innerHTML =
      '<div class="summary">' +
      circle("shield-check", "safe") +
      headline(
        t("Alert ended", "Тревога завершена"),
        t(
          "Location sharing is off. No real SMS was sent.",
          "Передача геопозиции отключена. Реальные SMS не отправлялись.",
        ),
      ) +
      '<button id="again" class="solid">' +
      t("Back to SOS", "Вернуться к SOS") +
      "</button></div>";
    $("again").onclick = () => {
      phase = "idle";
      safety();
    };
  }
}
// Projected metres on the local Bishkek map. Each waypoint is synthetic.
const corners = [
  [60, 3],
  [293, 13],
  [285, 154],
  [502, 164],
  [488, 440],
  [267, 431],
  [280, 270],
];
const points = [{ x: 60, y: 3, d: 0 }];
for (let i = 1; i < corners.length; i++) {
  const [x, y] = corners[i - 1],
    dx = corners[i][0] - x,
    dy = corners[i][1] - y;
  const length = Math.hypot(dx, dy),
    n = Math.ceil(length / 32),
    base = points.at(-1).d;
  for (let j = 1; j <= n; j++)
    points.push({
      x: x + (dx * j) / n,
      y: y + (dy * j) / n,
      d: base + (length * j) / n,
    });
}
function sample(to = selected) {
  const p = points[step];
  return {
    coords:
      (42.876 - p.y / 111200).toFixed(5) +
      "," +
      (74.603 + p.x / 81500).toFixed(5),
    to: [...to],
    distance: Math.round(p.d),
  };
}
let zoom = 1,
  cx = 60,
  cy = 3,
  scale = 1,
  drag;
const surface = $("surface");
function mapView() {
  const w = surface.clientWidth,
    h = surface.clientHeight;
  const min = Math.max(w / 2690, h / 2390);
  scale = Math.max(min, Math.min(w / (w < 560 ? 920 : 1290), h / 1100) * zoom);
  const edgeX = 1350 - w / 2 / scale,
    edgeY = 1200 - h / 2 / scale;
  cx = Math.min(edgeX, Math.max(-edgeX, cx));
  cy = Math.min(
    edgeY - (h * 0.04) / scale,
    Math.max(-edgeY - (h * 0.04) / scale, cy),
  );
  $("city").style.transform =
    "translate(" +
    (w / 2 - (1350 + cx) * scale) +
    "px," +
    (h * 0.46 - (1200 + cy) * scale) +
    "px) scale(" +
    scale +
    ")";
  $("city").style.setProperty("--inv", 1 / scale);
  $("minus").disabled = zoom <= 0.7 || scale === min;
  $("plus").disabled = zoom >= 2.5;
  const p = points[step];
  document.querySelectorAll("#labels>div").forEach((el) => {
    const x = (parseFloat(el.style.left) - 1350 - p.x) * scale;
    const y = (parseFloat(el.style.top) - 1200 - p.y) * scale;
    el.hidden =
      scale < Number(el.dataset.min) ||
      (Math.abs(x) < 110 && y > -85 && y < 28);
  });
}
function center() {
  cx = points[step].x;
  cy = points[step].y;
  mapView();
}
$("center").onclick = center;
$("plus").onclick = () => {
  zoom = Math.min(2.5, zoom * 1.3);
  mapView();
};
$("minus").onclick = () => {
  zoom = Math.max(0.7, zoom / 1.3);
  mapView();
};
surface.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, cx, cy];
  surface.setPointerCapture(e.pointerId);
};
surface.onpointermove = (e) => {
  if (!drag) return;
  cx = drag[2] - (e.clientX - drag[0]) / scale;
  cy = drag[3] - (e.clientY - drag[1]) / scale;
  mapView();
};
surface.onlostpointercapture = () => (drag = null);
new ResizeObserver(mapView).observe(surface);
function labels() {
  const places = [
    [-329, -258, "Panfilov Park", "Парк Панфилова", "trees", 0],
    [322, -151, "Oak Park", "Дубовый парк", "trees", 0],
    [59, -202, "History Museum", "Исторический музей", "landmark", 0.5],
    [794, -235, "Opera Theatre", "Театр оперы", "landmark", 0.4],
    [-776, -260, "Gorky Park", "Парк Горького", "trees", 0.4],
    [60, 70, "Ala-Too Square", "Площадь Ала-Тоо", "landmark", 0.36],
    [-395, -435, "Spartak Stadium", "Стадион «Спартак»", "building-2", 0.51],
    [-360, -11, "Chuy Ave", "пр. Чуй", 3, 0.37],
    [570, 26, "Chuy Ave", "пр. Чуй", 3, 0.42],
    [-332, 128, "Kyiv St", "ул. Киевская", 3, 0.44],
    [382, 159, "Kyiv St", "ул. Киевская", 3, 0.45],
    [276, 321, "Erkindik Blvd", "б-р Эркиндик", -87, 0.36],
    [-181, 317, "Panfilov St", "ул. Панфилова", -86, 0.47],
    [710, -118, "Abdrakhmanov St", "ул. Абдрахманова", -89, 0.5],
    [65, 424, "Toktogul St", "ул. Токтогула", 3, 0.38],
    [-565, -195, "Togolok Moldo St", "ул. Тоголок Молдо", -87, 0.49],
    [22, -519, "Frunze St", "ул. Фрунзе", 3, 0.39],
    [485, 339, "Tynystanov St", "ул. Тыныстанова", -87, 0.62],
    [200, 720, "Moscow St", "ул. Московская", 3, 0.35],
  ];
  $("labels").innerHTML = places
    .map(([x, y, en, ru, style, min]) => {
      const poi = typeof style === "string";
      return (
        '<div data-min="' +
        min +
        '" class="' +
        (poi ? "place " : "") +
        (style === "trees" ? "green" : "") +
        '" style="left:' +
        (1350 + x) +
        "px;top:" +
        (1200 + y) +
        "px;--angle:" +
        (poi ? 0 : style) +
        'deg">' +
        (poi ? circle(style) : "") +
        t(en, ru) +
        "</div>"
      );
    })
    .join("");
}
function locationUpdate() {
  const p = points[step],
    data = sample(routeRecipients);
  $("pin").style.left = 1350 + p.x + "px";
  $("pin").style.top = 1200 + p.y + "px";
  $("address").innerHTML =
    circle("map-pin") +
    "<div>" +
    t("Bishkek, Kyrgyzstan", "Бишкек, Кыргызстан") +
    "<small>" +
    data.coords.replace(",", ", ") +
    "</small></div>";
  $("trail").setAttribute(
    "points",
    points
      .slice(0, step + 1)
      .map((p) => p.x + "," + p.y)
      .join(" "),
  );
  const stats =
    data.distance +
    " " +
    t("m", "м") +
    " · " +
    (step + 1) +
    " " +
    t("GPS points", "точек GPS");
  if ($("stats")) $("stats").textContent = stats;
  if ($("preview") && $("modal").open)
    $("preview").innerHTML = bubble(data, false);
}
function tracking() {
  const title = running
    ? t("Tracking active", "Трекинг включён")
    : step
      ? step === points.length - 1
        ? t("Route complete", "Маршрут завершён")
        : t("Tracking stopped", "Трекинг остановлен")
      : t("Live tracking", "Трекинг маршрута");
  $("tracking").innerHTML =
    '<div class="info">' +
    circle("route") +
    "<div><h2>" +
    title +
    "</h2>" +
    (running || step
      ? '<small id="stats"></small>'
      : "<small>" +
        t(
          "Simulate a walk through Bishkek",
          "Прогулка по Бишкеку в деморежиме",
        ) +
        "</small>") +
    "</div></div>" +
    (running || step
      ? '<button class="link" id="sms">' +
        icon("message-square") +
        "SMS</button>"
      : "") +
    '<button class="' +
    (running ? "danger" : "solid") +
    '" id="toggle">' +
    icon(running ? "square" : "navigation") +
    (running
      ? t("Stop", "Стоп")
      : step
        ? t("Replay", "Заново")
        : t("Start tracking", "Начать трекинг")) +
    "</button>";
  $("toggle").onclick = running ? stop : play;
  if ($("sms"))
    $("sms").onclick = () =>
      showModal(
        t("Location update", "Обновление геопозиции"),
        "<p>" +
          t("Simulated SMS at each point.", "Имитация SMS в каждой точке.") +
          '</p><div id="preview">' +
          bubble(sample(routeRecipients), false) +
          "</div>",
      );
  locationUpdate();
}
function stop() {
  clearInterval(timer);
  running = false;
  tracking();
  contacts();
}
function play() {
  if (phase === "safe") {
    phase = "idle";
    safety();
  }
  step = 0;
  routeRecipients = [...selected];
  running = true;
  center();
  tracking();
  contacts();
  timer = setInterval(() => {
    step++;
    if (!drag) center();
    locationUpdate();
    if (step === points.length - 1) stop();
  }, 1000);
}
function disclaimer() {
  return t(
    "Simulation only. No real SMS, GPS access or emergency calls.",
    "Деморежим. Без отправки SMS, доступа к GPS и вызова экстренных служб.",
  );
}
function render() {
  document.documentElement.lang = lang;
  $("en").setAttribute("aria-pressed", lang === "en");
  $("ru").setAttribute("aria-pressed", lang === "ru");
  $("badge").innerHTML = icon("flask-conical") + t("Demo mode", "Деморежим");
  $("note").innerHTML = icon("info") + disclaimer();
  button("help", t("How it works", "Как это работает"), "circle-help", true);
  button("reset", t("Reset demo", "Сбросить демо"), "rotate-ccw");
  button("plus", t("Zoom in", "Приблизить"), "plus");
  button("minus", t("Zoom out", "Отдалить"), "minus");
  button("center", t("Recenter", "К местоположению"), "locate-fixed");
  labels();
  mapView();
  safety();
  tracking();
}
$("reset").onclick = () => {
  clearInterval(timer);
  clearInterval(countdown);
  running = false;
  step = 0;
  zoom = 1;
  phase = "idle";
  selected = [0, 1];
  center();
  render();
  toast(t("Demo reset", "Демо сброшено"));
};
$("en").onclick = () => {
  lang = "en";
  render();
};
$("ru").onclick = () => {
  lang = "ru";
  render();
};
render();
