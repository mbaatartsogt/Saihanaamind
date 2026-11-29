/**
 * Нэмэлт бараа: Anker цэнэглэх хэрэгсэл, ClassVR, IQMeet хурлын / танилцуулгын төхөөрөмж.
 *
 * ⚠️ Үнэ: Anker-ийн 4 бараа нь албан ёсны вэбсайтын ($) үнээс хөрвүүлсэн ойролцоо дүн.
 * Desktop Hub, ClassVR, IQMeet бүтээгдэхүүний үнэ ЖИШЭЭ — нийлүүлэгчийн үнээр admin-аас засна.
 * Үзүүлэлтэд зөвхөн үйлдвэрлэгчийн зарласан онцлогийг оруулсан; дэлгэрэнгүйг нийлүүлэгчээс авч нэмнэ.
 */
import type { SeedCategory, SeedProduct } from "./data.js";

export const EXTRA_CATEGORIES: SeedCategory[] = [
  { slug: "wireless-chargers", name: "Утасгүй цэнэглэгч", description: "MagSafe, Qi2 цэнэглэх станц", icon: "zap", parent: "accessories", sortOrder: 4 },
  { slug: "hubs-docks", name: "Hub, док станц", description: "USB-C hub, док станц", icon: "usb", parent: "accessories", sortOrder: 5 },
  { slug: "conference", name: "Хурлын төхөөрөмж", description: "Видео хурал, утасгүй танилцуулга, сургалтын шийдэл", icon: "video", sortOrder: 8 },
  { slug: "video-conferencing", name: "Видео хурал", description: "Видео бар, PTZ камер, speakerphone", icon: "video", parent: "conference", sortOrder: 1 },
  { slug: "wireless-presentation", name: "Утасгүй танилцуулга", description: "Дэлгэц хуваалцах систем, товч", icon: "presentation", parent: "conference", sortOrder: 2 },
];

export const EXTRA_BRANDS = [
  { slug: "classvr", name: "ClassVR" },
  { slug: "iqmeet", name: "IQ Brand" },
];

const DARK: [string, string] = ["Хар", "#2a2b2e"];

export const EXTRA_PRODUCTS: SeedProduct[] = [
  // ───────── Anker ─────────
  {
    slug: "anker-maggo-2-pro-power-bank",
    name: "Anker MagGo 2 Pro соронзон power bank (10K, Qi2 25W)",
    brand: "anker",
    category: "power-banks",
    kind: "magpowerbank",
    short: "Qi2.2 25W соронзон утасгүй цэнэглэлт, ухаалаг дэлгэц, эвхэгддэг тулгуур.",
    intro:
      "Утасны ар талд соронзоор наалдаж, Qi2.2 стандартын 25W хурдан утасгүй цэнэглэлтээр цэнэглэнэ. Хажуугийн ухаалаг дэлгэцээр цэнэгийн түвшнийг харж, тулгуурыг нь дэлгээд утсаа босоо байрлуулна.",
    keywords: "анкер магго anker maggo 2 pro power bank повербанк павербанк соронзон magsafe qi2 утасгүй",
    featured: true,
    sold: 64,
    addedDaysAgo: 7,
    variants: [{ color: "Хар", hex: "#3a4150", price: 429000, sale: 349000 }],
    specs: [
      ["Батерей", "Багтаамж", "10,000 mAh"],
      ["Цэнэглэлт", "Утасгүй", "Qi2.2, 25W хүртэл"],
      ["Цэнэглэлт", "Бэхэлгээ", "Соронзон (MagSafe-тэй нийцтэй)"],
      ["Ерөнхий", "Дэлгэц", "Ухаалаг дэлгэц"],
      ["Ерөнхий", "Тулгуур", "Эвхэгддэг"],
    ],
  },
  {
    slug: "anker-magstand-charging-station",
    name: "Anker MagStand цэнэглэх станц",
    brand: "anker",
    category: "wireless-chargers",
    kind: "magstand",
    short: "Орны хажууд зориулсан бүх-нэг-дор цэнэглэх станц: утасгүй болон утастай.",
    intro:
      "Утас, чихэвч, ухаалаг цагаа нэг дор цэнэглэх шинэ загвар. Орны хажуугийн ширээнд зай хэмнэж, шөнөжин эмх цэгцтэй цэнэглэнэ.",
    keywords: "анкер магстанд anker magstand станц утасгүй цэнэглэгч wireless charger magsafe",
    sold: 21,
    addedDaysAgo: 7,
    variants: [{ color: "Хар", hex: "#2a2b2e", price: 459000, sale: 369000 }],
    specs: [
      ["Цэнэглэлт", "Төрөл", "Утасгүй + утастай"],
      ["Ерөнхий", "Загвар", "Бүх-нэг-дор цэнэглэх станц"],
      ["Ерөнхий", "Зориулалт", "Орны хажуу, ширээ"],
    ],
  },
  {
    slug: "anker-laptop-charger-pro",
    name: "Anker Laptop Charger Pro",
    brand: "anker",
    category: "chargers",
    kind: "smartcharger",
    short: "Laptop-ын батерейг хамгаалдаг дэлхийн анхны ухаалаг цэнэглэгч.",
    intro:
      "Холбогдмогц laptop-ын батерейг хамгаалах горимд цэнэглэж, батерейн ашиглалтын хугацааг 40% хүртэл уртасгана (үйлдвэрлэгчийн мэдээлэл). Дэлгэц дээр цэнэглэж буй төхөөрөмж, хүчийг харуулна.",
    keywords: "анкер anker laptop charger pro цэнэглэгч зөөврийн компьютер macbook ноутбук адаптер",
    featured: true,
    sold: 38,
    addedDaysAgo: 7,
    variants: [{ color: "Мөнгөлөг", hex: "#d9dadc", price: 239000, sale: 169000 }],
    specs: [
      ["Цэнэглэлт", "Онцлог", "Laptop-ын батерей хамгаалах ухаалаг цэнэглэлт"],
      ["Цэнэглэлт", "Батерейн наслалт", "40% хүртэл уртасна (үйлдвэрлэгчийн мэдээлэл)"],
      ["Ерөнхий", "Дэлгэц", "Ухаалаг дэлгэц"],
      ["Холболт", "Порт", "USB-C"],
    ],
  },
  {
    slug: "anker-nano-charger-45w-smart-display",
    name: "Anker Nano Charger (45W, ухаалаг дэлгэц, 180° эвхэгддэг)",
    brand: "anker",
    category: "chargers",
    kind: "smartcharger",
    short: "45W авсаархан цэнэглэгч, iPhone-ийг автоматаар танина, 180° эвхэгддэг залгуур.",
    intro:
      "OTA шинэчлэлтээр iPhone-ийн загварыг автоматаар таньж тохирох хүчээр цэнэглэнэ. Ухаалаг дэлгэцтэй, залгуур нь 180° эвхэгддэг тул цүнхэнд эвтэйхэн.",
    keywords: "анкер нано anker nano charger 45w цэнэглэгч адаптер iphone usb-c",
    sold: 92,
    addedDaysAgo: 7,
    variants: [{ color: "Хар", hex: "#26272a", price: 139000, sale: 109000 }],
    specs: [
      ["Цэнэглэлт", "Хүч", "45W"],
      ["Цэнэглэлт", "Онцлог", "iPhone-ийг OTA шинэчлэлтээр автоматаар танина"],
      ["Ерөнхий", "Дэлгэц", "Ухаалаг дэлгэц"],
      ["Ерөнхий", "Залгуур", "180° эвхэгддэг"],
      ["Холболт", "Порт", "USB-C"],
    ],
  },
  {
    slug: "anker-desktop-usb-c-hub",
    name: "Anker Desktop USB-C Hub",
    brand: "anker",
    category: "hubs-docks",
    kind: "hub",
    short: "Өндөр давтамжтай (240Hz) дэлгэц холбох боломжтой ширээний USB-C hub.",
    intro:
      "Салбартаа анхны өндөр давтамжтай USB-C hub: тоглоомын болон ажлын 240Hz дэлгэцийг laptop-доо холбоно. Урд талын дэлгэцээр холболтын төлөвийг харуулна.",
    keywords: "анкер хаб anker desktop usb-c hub dock док станц 240hz монитор",
    sold: 12,
    addedDaysAgo: 7,
    variants: [{ color: "Саарал", hex: "#5c5f66", price: 599000 }],
    specs: [
      ["Дэлгэц", "Давтамж", "240Hz хүртэл"],
      ["Холболт", "Төрөл", "USB-C hub"],
      ["Ерөнхий", "Дэлгэц", "Төлөв харуулах дэлгэцтэй"],
    ],
  },

  // ───────── ClassVR ─────────
  {
    slug: "classvr-headset",
    name: "ClassVR сургалтын VR шил",
    brand: "classvr",
    category: "vr",
    kind: "vr",
    short: "Сургууль, сургалтын төвд зориулсан бие даан ажилладаг VR шил.",
    intro:
      "Ангид зориулсан VR шил: багш нэг дор олон сурагчийн шилийг удирдаж, хичээлийн агуулгыг виртуал орчинд үзүүлнэ. Сургуулийн захиалгаар иж бүрдлээр нийлүүлнэ.",
    keywords: "класс вр classvr vr шил сургууль сургалт боловсрол education",
    sold: 6,
    addedDaysAgo: 7,
    variants: [{ color: "Улбар шар", hex: "#e4703a", price: 1490000 }],
    specs: [
      ["Ерөнхий", "Төрөл", "Бие даан ажилладаг VR шил"],
      ["Ерөнхий", "Зориулалт", "Сургууль, сургалтын төв"],
    ],
  },

  // ───────── IQMeet: видео хурал ─────────
  {
    slug: "iqmeet-videobar-hy300",
    name: "IQMeet Videobar HY300",
    brand: "iqmeet",
    category: "video-conferencing",
    kind: "videobar",
    short: "Дунд болон том хурлын өрөөнд зориулсан 4K AI видео бар.",
    intro: "Камер, микрофон, чанга яригчийг нэг төхөөрөмжид нэгтгэсэн 4K AI видео бар. Дунд болон том хурлын өрөөнд зориулагдсан.",
    keywords: "видео бар videobar hy300 iqmeet iq хурал zoom teams камер 4k",
    sold: 9,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 3990000 }],
    specs: [
      ["Камер", "Нягтрал", "4K"],
      ["Ерөнхий", "Онцлог", "AI видео бар"],
      ["Ерөнхий", "Зориулалт", "Дунд болон том хурлын өрөө"],
    ],
  },
  {
    slug: "iqmeet-speakerphone-s350",
    name: "IQMeet Speakerphone S350",
    brand: "iqmeet",
    category: "video-conferencing",
    kind: "speakerphone",
    short: "Утасгүй, каскад холбогддог хурлын speakerphone.",
    intro: "Утасгүй хурлын speakerphone. Олон төхөөрөмжийг каскадаар холбож том өрөөг бүрэн хамруулна.",
    keywords: "спикерфон speakerphone s350 iqmeet хурал микрофон чанга яригч",
    sold: 14,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 990000 }],
    specs: [
      ["Холболт", "Төрөл", "Утасгүй"],
      ["Ерөнхий", "Онцлог", "Каскад холболт"],
    ],
  },
  {
    slug: "iqmeet-conference-cam-cv810-gen2",
    name: "IQMeet Conference Cam CV810 GEN2",
    brand: "iqmeet",
    category: "video-conferencing",
    kind: "ptzcam",
    short: "AI автомат хүрээлэлттэй 4K PTZ хурлын камер.",
    intro: "Ярьж буй хүнийг AI-аар автоматаар хүрээлдэг 4K PTZ (эргэдэг, хазайдаг, томруулдаг) хурлын камер.",
    keywords: "хурлын камер conference cam cv810 ptz 4k iqmeet",
    sold: 7,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 4490000 }],
    specs: [
      ["Камер", "Нягтрал", "4K"],
      ["Камер", "Төрөл", "PTZ"],
      ["Камер", "Онцлог", "AI автомат хүрээлэлт"],
    ],
  },
  {
    slug: "iqmeet-video-conferencing-kit-avs200",
    name: "IQMeet Video Conferencing Kit AVS200",
    brand: "iqmeet",
    category: "video-conferencing",
    kind: "confkit",
    short: "Том өрөөнд зориулсан PTZ камер ба speakerphone-той иж бүрдэл.",
    intro: "PTZ камер, speakerphone хоёрыг нэг иж бүрдэлд багтаасан, том хурлын өрөөнд зориулсан бүх-нэг-дор шийдэл.",
    keywords: "видео хурлын иж бүрдэл conferencing kit avs200 iqmeet ptz speakerphone",
    sold: 4,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 5990000 }],
    specs: [
      ["Ерөнхий", "Бүрдэл", "PTZ камер + speakerphone"],
      ["Ерөнхий", "Зориулалт", "Том хурлын өрөө"],
    ],
  },

  // ───────── IQMeet: утасгүй танилцуулга ─────────
  {
    slug: "iqmeet-matrix-wp55",
    name: "IQMeet Matrix WP55",
    brand: "iqmeet",
    category: "wireless-presentation",
    kind: "router",
    short: "Бүлгийн сургалтад зориулсан олон дэлгэцийн интерактив хамтын ажиллагаа.",
    intro: "Ангийн олон дэлгэц рүү зэрэг дамжуулж, бүлгээр хамтран ажиллах интерактив систем.",
    keywords: "matrix wp55 iqmeet утасгүй дэлгэц хуваалцах сургалт анги",
    sold: 3,
    addedDaysAgo: 7,
    variants: [{ color: "Саарал", hex: "#3a3b3d", price: 2490000 }],
    specs: [
      ["Ерөнхий", "Төрөл", "Олон дэлгэцийн утасгүй хамтын ажиллагаа"],
      ["Ерөнхий", "Зориулалт", "Бүлгийн сургалт"],
    ],
  },
  {
    slug: "iqmeet-byom-wp50",
    name: "IQMeet BYOM WP50",
    brand: "iqmeet",
    category: "wireless-presentation",
    kind: "router",
    short: "Хурал хурдан, ухаалаг явуулах утасгүй хурлын өрөөний шийдэл.",
    intro: "Оролцогчид өөрийн laptop-оо утасгүйгээр холбож, өрөөний камер, дэлгэцийг шууд ашиглана (BYOM).",
    keywords: "byom wp50 iqmeet утасгүй хурлын өрөө wireless meeting",
    sold: 5,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 1990000 }],
    specs: [
      ["Ерөнхий", "Төрөл", "Утасгүй хурлын өрөөний систем (BYOM)"],
    ],
  },
  {
    slug: "iqmeet-byom-wp40",
    name: "IQMeet BYOM WP40",
    brand: "iqmeet",
    category: "wireless-presentation",
    kind: "router",
    short: "BYOD хуралд зориулсан утасгүй танилцуулгын систем.",
    intro: "Хувийн төхөөрөмжөөсөө (BYOD) танилцуулгаа хурлын өрөөний дэлгэц рүү утасгүйгээр дамжуулна.",
    keywords: "byom wp40 iqmeet byod утасгүй танилцуулга presentation",
    sold: 6,
    addedDaysAgo: 7,
    variants: [{ color: DARK[0], hex: DARK[1], price: 1690000 }],
    specs: [
      ["Ерөнхий", "Төрөл", "Утасгүй танилцуулгын систем (BYOD)"],
    ],
  },
  {
    slug: "iqmeet-button-gen2",
    name: "IQMeet Button Gen2",
    brand: "iqmeet",
    category: "wireless-presentation",
    kind: "dongle",
    short: "Утасгүй танилцуулга хуваалцах товч (dongle).",
    intro: "Laptop-доо залгаад товч дарахад дэлгэц хурлын өрөөний дэлгэц рүү шууд дамжина.",
    keywords: "button gen2 dongle iqmeet утасгүй танилцуулга товч",
    sold: 11,
    addedDaysAgo: 7,
    variants: [{ color: "Саарал", hex: "#5c5f66", price: 690000 }],
    specs: [
      ["Ерөнхий", "Төрөл", "Утасгүй танилцуулгын товч (dongle)"],
    ],
  },
];
