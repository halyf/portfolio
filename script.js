const cards = [...document.querySelectorAll(".project-card")];
const filters = [...document.querySelectorAll(".filter")];
const modal = document.getElementById("project-modal");
const modalExperience = document.getElementById("modal-experience");

document.getElementById("project-count").textContent = String(cards.length).padStart(2, "0");

const techIcons = {
  Python: "python",
  Prefect: "prefect",
  MinIO: "minio",
  DuckDB: "duckdb",
  JavaScript: "javascript",
  "HTML/CSS/JavaScript": "javascript",
  HTML: "html",
  "HTML/CSS": "html",
  Supabase: "supabase",
  PostgreSQL: "postgresql",
  Kotlin: "kotlin",
  Android: "android",
  Bluetooth: "bluetooth",
  Flask: "flask",
  "SAP REST": "sap",
  Pandas: "pandas",
  "Three.js": "threedotjs",
  Hilt: "kotlin",
  Coroutines: "kotlin",
  Room: "sqlite",
  "Power BI": "powerbi",
  MySQL: "mysql",
  SAP: "sap",
  Excel: "excel",
};

function addTechIcons(container) {
  container.querySelectorAll("span").forEach((tag) => {
    if (tag.querySelector("img")) return;
    const name = tag.textContent.trim();
    tag.classList.add("tech-tag");
    if (name === "TrackSDK") {
      const icon = document.createElement("img");
      icon.src = "assets/aofrio-logo.png";
      icon.alt = "";
      tag.prepend(icon);
    } else if (techIcons[name]) {
      const icon = document.createElement("img");
      icon.src = `assets/icons/${techIcons[name]}.svg`;
      icon.alt = "";
      tag.prepend(icon);
    } else {
      const fallback = document.createElement("span");
      fallback.className = "tech-fallback";
      fallback.textContent = name.slice(0, 1).toUpperCase();
      fallback.setAttribute("aria-hidden", "true");
      tag.prepend(fallback);
    }
  });
}

document.querySelectorAll(".tags, .modal-tags").forEach(addTechIcons);

filters.forEach((button) => {
  button.addEventListener("click", () => {
    filters.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const filter = button.dataset.filter;
    cards.forEach((card) => {
      card.classList.toggle("hidden", filter !== "todos" && card.dataset.category !== filter);
    });
  });
});

function createFlowNode(title, detail, iconSrc, iconAlt = "") {
  const node = document.createElement("article");
  node.className = "flow-node-card";
  if (iconSrc) {
    const icons = Array.isArray(iconSrc) ? iconSrc : [iconSrc];
    const iconRow = document.createElement("div");
    iconRow.className = "flow-icons";
    icons.forEach((src, index) => {
      const icon = document.createElement("img");
      icon.src = src;
      icon.alt = Array.isArray(iconAlt) ? (iconAlt[index] || "") : (index === 0 ? iconAlt : "");
      icon.loading = "lazy";
      iconRow.appendChild(icon);
    });
    node.appendChild(iconRow);
  }
  const heading = document.createElement("h3");
  heading.textContent = title;
  const text = document.createElement("p");
  text.textContent = detail;
  node.append(heading, text);
  return node;
}

function createFlowStrip(nodes) {
  const strip = document.createElement("div");
  strip.className = "flow-strip";
  nodes.forEach((node, index) => {
    strip.appendChild(node);
    if (index < nodes.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "flow-arrow";
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");
      strip.appendChild(arrow);
    }
  });
  return strip;
}

function buildPowerGallery(experience) {
  const screens = [
    ["01-overview-mercado.jpg", "Overview de Mercado"],
    ["02-base-de-dados.jpg", "Base de Dados"],
    ["03-acompanhamento-venda-zero.jpg", "Acompanhamento Venda Zero"],
    ["04-semaforo-venda-zero.jpg", "Semáforo de Venda Zero"],
    ["05-reincidencia-venda-zero.jpg", "Reincidência de Venda Zero"],
    ["06-ranking-performance.jpg", "Ranking e Performance"],
  ];
  const gallery = document.createElement("section");
  gallery.className = "power-gallery";
  const tabs = document.createElement("div");
  tabs.className = "power-gallery-tabs";
  const image = document.createElement("img");
  image.className = "power-gallery-image";
  image.src = `performance-de-equipamentos/assets/screenshots/${screens[0][0]}`;
  image.alt = screens[0][1];
  image.loading = "lazy";

  screens.forEach(([file, title], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.className = index === 0 ? "active" : "";
    button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
    button.addEventListener("click", () => {
      tabs.querySelectorAll("button").forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
      image.src = `performance-de-equipamentos/assets/screenshots/${file}`;
      image.alt = title;
    });
    tabs.appendChild(button);
  });

  gallery.append(tabs, image);
  experience.appendChild(gallery);

  const architecture = document.createElement("section");
  architecture.className = "data-architecture";
  architecture.appendChild(createFlowStrip([
    createFlowNode("SAP", "Exportações em Excel", "assets/icons/sap.svg", "SAP"),
    createFlowNode("Python + Pandas", "5 scripts ETL sequenciais", "assets/icons/python.svg", "Python"),
    createFlowNode("MySQL", "Dimensões e fatos", "assets/icons/mysql.svg", "MySQL"),
    createFlowNode("Power BI + DAX", "Métricas e indicadores", "assets/icons/powerbi.svg", "Power BI"),
  ]));
  experience.appendChild(architecture);
}

function buildLiveOffice(card, experience) {
  const tabs = document.createElement("div");
  tabs.className = "live-tabs";
  const officeButton = document.createElement("button");
  officeButton.type = "button";
  officeButton.textContent = "Painel 3D da Oficina";
  officeButton.className = "active";
  officeButton.setAttribute("aria-pressed", "true");
  const teamButton = document.createElement("button");
  teamButton.type = "button";
  teamButton.textContent = "Painel dos Técnicos";
  teamButton.setAttribute("aria-pressed", "false");
  const iframe = document.createElement("iframe");
  iframe.className = "live-preview";
  iframe.title = "Painel 3D da Oficina";
  iframe.src = card.dataset.liveOffice;
  iframe.loading = "lazy";

  function switchPanel(button, otherButton, src, title) {
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    otherButton.classList.remove("active");
    otherButton.setAttribute("aria-pressed", "false");
    iframe.src = src;
    iframe.title = title;
  }
  officeButton.addEventListener("click", () => switchPanel(officeButton, teamButton, card.dataset.liveOffice, "Painel 3D da Oficina"));
  teamButton.addEventListener("click", () => switchPanel(teamButton, officeButton, card.dataset.liveTeam, "Painel dos Técnicos"));

  tabs.append(officeButton, teamButton);
  experience.append(tabs, iframe);
  experience.appendChild(createFlowStrip([
    createFlowNode("API SAP", "Dados operacionais", "assets/icons/sap.svg", "SAP"),
    createFlowNode("Flask", "Processamento e cache", "assets/icons/flask.svg", "Flask"),
    createFlowNode("Frontend", "Renderização dos indicadores", "assets/icons/javascript.svg", "JavaScript"),
  ]));
}

function buildDataLake(card, experience) {
  const lakeGallery = document.createElement("section");
  lakeGallery.className = "power-gallery";
  const lakeTabs = document.createElement("div");
  lakeTabs.className = "power-gallery-tabs";
  const lakeImage = document.createElement("img");
  lakeImage.className = "power-gallery-image";
  lakeImage.loading = "lazy";

  const lakeScreens = [
    ["assets/aofrio-minio.png", "MinIO — Camadas de dados"],
    ["assets/aofrio-prefect.png", "Prefect — Orquestração dos fluxos"],
  ];
  lakeImage.src = lakeScreens[0][0];
  lakeImage.alt = lakeScreens[0][1];

  lakeScreens.forEach(([src, title], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.className = index === 0 ? "active" : "";
    button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
    button.addEventListener("click", () => {
      lakeTabs.querySelectorAll("button").forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
      lakeImage.src = src;
      lakeImage.alt = title;
    });
    lakeTabs.appendChild(button);
  });
  lakeGallery.append(lakeTabs, lakeImage);
  experience.appendChild(lakeGallery);

  const iframe = document.createElement("iframe");
  iframe.className = "live-preview";
  iframe.title = "Dashboard estático do Data Lake";
  iframe.src = card.dataset.liveLake;
  iframe.loading = "lazy";
  experience.appendChild(iframe);

  const actions = document.createElement("div");
  actions.className = "live-actions";
  const live = document.createElement("a");
  live.className = "button";
  live.href = card.dataset.liveLake;
  live.target = "_blank";
  live.rel = "noopener noreferrer";
  live.textContent = "Abrir dashboard";
  actions.appendChild(live);
  experience.appendChild(actions);

  const architecture = document.createElement("section");
  architecture.className = "data-architecture";
  architecture.appendChild(createFlowStrip([
    createFlowNode("ConnectGEM", "Coleta de dados", "assets/cooler.png", "Cooler"),
    createFlowNode("API AoFrio", "Dados operacionais", "assets/aofrio-logo.png", "AoFrio"),
    createFlowNode("Prefect", "Orquestração", "assets/icons/prefect.svg", "Prefect"),
    createFlowNode("Bronze / Silver / Gold", "Armazenamento em camadas", null),
    createFlowNode("MinIO + DuckDB", "Armazenamento e consulta", "assets/icons/duckdb.svg", "DuckDB"),
  ]));
  experience.appendChild(architecture);
}

function buildPreview(card, experience) {
  if (card.dataset.title === "ConnectGEM" && card.dataset.video) {
    const phone = document.createElement("div");
    phone.className = "phone-shell phone-shell-modal";
    const video = document.createElement("video");
    video.src = card.dataset.video;
    video.poster = card.dataset.preview;
    video.muted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute("aria-label", "Demonstração do aplicativo ConnectGEM");
    phone.appendChild(video);
    experience.appendChild(phone);
  } else {
  const image = document.createElement("img");
  image.src = card.dataset.preview;
  image.alt = `Prévia real de ${card.dataset.title}`;
  image.loading = "lazy";
  experience.appendChild(image);
  }

  if (card.dataset.title === "ConnectGEM") {
    const flow = document.createElement("section");
    flow.className = "data-architecture";
    flow.appendChild(createFlowStrip([
      createFlowNode("Cooler", "Dados por Bluetooth", "assets/cooler.png", "Cooler"),
      createFlowNode("ConnectGEM", "Captura e processamento", "assets/icons/bluetooth.svg", "Bluetooth"),
      createFlowNode("AoFrio", "Envio consolidado", "assets/aofrio-logo.png", "AoFrio"),
    ]));
    experience.appendChild(flow);
  }

}

function buildMarketDashboard(card, experience) {
  const screens = [
    ["01-visao-geral-eua.png", "Visão geral dos mercados"],
    ["02-detalhe-ativo.png", "Detalhe de um ativo"],
  ];
  const gallery = document.createElement("section");
  gallery.className = "power-gallery";
  const tabs = document.createElement("div");
  tabs.className = "power-gallery-tabs";
  const image = document.createElement("img");
  image.className = "power-gallery-image";
  image.src = `assets/market-dashboard/${screens[0][0]}`;
  image.alt = screens[0][1];
  image.loading = "lazy";

  screens.forEach(([file, title], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.className = index === 0 ? "active" : "";
    button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
    button.addEventListener("click", () => {
      tabs.querySelectorAll("button").forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
      image.src = `assets/market-dashboard/${file}`;
      image.alt = title;
    });
    tabs.appendChild(button);
  });
  gallery.append(tabs, image);
  experience.appendChild(gallery);

  const architecture = document.createElement("section");
  architecture.className = "data-architecture";
  architecture.appendChild(createFlowStrip([
    createFlowNode(
      "Fontes de mercado",
      "Yahoo Finance • B3 • CoinGecko",
      ["assets/icons/yahoo.svg", "assets/icons/b3.svg", "assets/icons/coingecko.svg"],
      ["Yahoo Finance", "B3", "CoinGecko"]
    ),
    createFlowNode(
      "Supabase",
      "PostgreSQL • Edge Functions",
      ["assets/icons/supabase.svg", "assets/icons/postgresql.svg"],
      ["Supabase", "PostgreSQL"]
    ),
    createFlowNode(
      "Navegador",
      "JavaScript • Cálculo dos indicadores",
      "assets/icons/javascript.svg",
      "JavaScript"
    ),
    createFlowNode("Market Dashboard", "Termômetro • Calendário • Gráficos", "assets/icons/html.svg", "HTML"),
  ]));
  experience.appendChild(architecture);

  const actions = document.createElement("div");
  actions.className = "live-actions";
  const dashboard = document.createElement("a");
  dashboard.className = "button";
  dashboard.href = "https://halyf.github.io/market-dashboard/";
  dashboard.target = "_blank";
  dashboard.rel = "noopener noreferrer";
  dashboard.textContent = "Abrir dashboard";
  actions.appendChild(dashboard);
  const repository = document.createElement("a");
  repository.className = "button";
  repository.href = card.dataset.repository;
  repository.target = "_blank";
  repository.rel = "noopener noreferrer";
  repository.textContent = "Abrir repositório no GitHub";
  actions.appendChild(repository);
  experience.appendChild(actions);
}

function openProject(card) {
  if (!modal) return;
  document.getElementById("modal-number").textContent = card.dataset.number;
  document.getElementById("modal-type").textContent = card.dataset.type;
  document.getElementById("modal-title").textContent = card.dataset.title;
  document.getElementById("modal-problem").textContent = card.dataset.problem;
  document.getElementById("modal-solution").textContent = card.dataset.solution;
  document.getElementById("modal-role").textContent = card.dataset.role;
  document.getElementById("modal-result").textContent = card.dataset.result;

  modalExperience.replaceChildren();
  if (card.dataset.market) buildMarketDashboard(card, modalExperience);
  else if (card.dataset.powerFlow) buildPowerGallery(modalExperience);
  else if (card.dataset.liveOffice) buildLiveOffice(card, modalExperience);
  else if (card.dataset.liveLake) buildDataLake(card, modalExperience);
  else if (card.dataset.preview) buildPreview(card, modalExperience);

  const tech = document.getElementById("modal-tech");
  tech.replaceChildren();
  card.dataset.tech.split("|").forEach((item) => {
    const tag = document.createElement("span");
    tag.textContent = item;
    tech.appendChild(tag);
  });
  addTechIcons(tech);

  const features = document.getElementById("modal-features");
  features.replaceChildren();
  card.dataset.feature.split("|").forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    features.appendChild(li);
  });

  if (!modal.open) {
    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }
  }
}

cards.forEach((card) => {
  const button = card.querySelector(".details-button");
  button.addEventListener("click", (event) => {
    event.preventDefault();
    openProject(card);
  });

  const visual = card.querySelector(".project-visual");
  if (visual) {
    visual.setAttribute("role", "button");
    visual.setAttribute("tabindex", "0");
    visual.setAttribute("aria-label", `Ver detalhes de ${card.dataset.title}`);
    visual.addEventListener("click", () => openProject(card));
    visual.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openProject(card);
      }
    });
  }
});

document.querySelector(".modal-close").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});

const navLinks = [...document.querySelectorAll(".nav a")];
const sections = [...document.querySelectorAll("main section[id]")];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
    });
  });
}, { rootMargin: "-35% 0px -55%" });
sections.forEach((section) => observer.observe(section));
