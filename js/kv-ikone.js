"use strict";
// KVIZONA · ikone umjesto emojija.
// Emoji na početku natpisa (u gumbima, naslovima, porukama) zamjenjuje se tankom crtanom ikonom istog stila.
// Ne dira sadržaj pitanja i odgovora (emoji tamo može biti dio pitanja) ni nizove emojija (npr. 🟩🟨 u rezultatu).
(() => {
const NS = "http://www.w3.org/2000/svg";
// 24 × 24, crte bez ispune; "f:" na početku = ispunjeni oblik
const P = {
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15c2 .6 3.3 2.2 3.8 5",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4",
  medal: "M8 3l4 7 4-7M12 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 14v4",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  brain: "M12 5a3 3 0 0 0-5.6-1.5A3.5 3.5 0 0 0 4 9.5a3.5 3.5 0 0 0 1 6.5 3.5 3.5 0 0 0 7 1.5zM12 5a3 3 0 0 1 5.6-1.5A3.5 3.5 0 0 1 20 9.5a3.5 3.5 0 0 1-1 6.5 3.5 3.5 0 0 1-7 1.5zM12 5v13M8 9.5c1.5 0 2.5 1 2.5 2.5M16 9.5c-1.5 0-2.5 1-2.5 2.5",
  fire: "M12 22c4 0 7-2.7 7-6.5 0-3.5-2.5-5.5-4-8-1 2-2 3-3.5 3.5C11 8 11 5 12 2 8 4 5 8.5 5 15.5 5 19.3 8 22 12 22z",
  shuffle: "M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  swords: "M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 21 3v3L15 12M5 14l6 6M7 17l-3 3M3 19l2 2",
  repeat: "M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  timer: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2.5M9 2h6",
  share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
  finish: "M5 21V4M5 4h13l-2 4 2 4H5",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  check: "M5 12l5 5 9-10",
  checkc: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6",
  x: "M6 6l12 12M18 6 6 18",
  sprout: "M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 14c0-3 2.5-5 6-5 0 3.5-2.5 5-6 5z",
  leaf: "M5 19c0-9 6-14 15-15-1 9-6 15-15 15zM5 19l8-8",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  landmark: "M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10h20L12 3z",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M8 7h7",
  books: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 2.5 15.5-3.5 1z",
  pin: "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  warn: "M12 3 2 20h20zM12 10v4M12 17h.01",
  text: "M4 19 9 5h1l5 14M6 14h7M16 19v-6a3 3 0 0 1 6 0v6M16 16h6",
  teacher: "M3 4h18v11H3zM8 21l4-6 4 6M7 9h6",
  flag: "M5 21V4M5 4c3-1.5 5 1.5 8 0s4-1 6 0v9c-2-1-3-1.5-6 0s-5-1.5-8 0",
  tree: "M12 2l5 7h-3l5 6h-4l4 5H5l4-5H5l5-6H7zM12 20v2",
  scale: "M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z",
  phone: "M7 2h10v20H7zM11 18h2",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  skip: "M5 5l8 7-8 7zM13 5l8 7-8 7",
  expand: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  sound: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  mute: "M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6",
  image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  palette: "M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M11 7.5h.01M15.5 8h.01",
  ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7l4 3-1.5 4.5h-5L8 10zM12 7V3.5M16 10l3.5-1M14.5 14.5l2 3M9.5 14.5l-2 3M8 10 4.5 9",
  basket: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8",
  microscope: "M9 3h4l-1 8h-2zM11 11v3M6 21h12M8 21a6 6 0 0 1 8-9.5M14 6l3 1",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9",
  film: "M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4",
  tv: "M3 7h18v12H3zM8 3l4 4 4-4",
  game: "M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M16 12h.01M18 13.5h.01",
  castle: "M4 21V9h3V6h2v3h2V4h2v5h2V6h2v3h3v12zM10 21v-4a2 2 0 0 1 4 0v4",
  speech: "M4 5h16v11H9l-5 4z",
  puzzle: "M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z",
  bag: "M6 8h12l1 13H5zM9 8V6a3 3 0 0 1 6 0v2",
  pencil: "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",
  hash: "M5 9h14M5 15h14M10 4 8 20M16 4l-2 16",
  pointer: "M9 11V4a1.5 1.5 0 0 1 3 0v6M12 10V9a1.5 1.5 0 0 1 3 0v2M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 15a1.5 1.5 0 0 1 2.5-1.5L9 16",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  question: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7M12 17h.01",
  save: "M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7",
  plate: "M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 4v6M2 10v10M22 4c-1.5 1-2 3-2 6h2v10",
  ring: "M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9 4h6l-3 5z",
  rocket: "M12 2c3 2.5 5 6.5 5 10.5L15.5 16h-7L7 12.5C7 8.5 9 4.5 12 2zM8.5 16 6 18.5 7 21l3-2M15.5 16l2.5 2.5L17 21l-3-2M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 16v4",
  car: "M3 16v-4l2-5h14l2 5v4zM3 16v3h3v-3M18 16v3h3v-3M7 13h.01M17 13h.01",
  dragon: "M3 20c3-1 4-4 4-7 3 2 6 1 8-1-2 0-3-1-3-3 3 0 5-2 6-5 1 3 3 4 3 7s-3 7-9 8-7 1-9 1z",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z",
  egg: "M12 21c4 0 7-3 7-7.5S15.5 3 12 3 5 9 5 13.5 8 21 12 21z",
  laptop: "M5 5h14v10H5zM2 19h20",
  bone: "M8.2 6.4a2.3 2.3 0 1 0-3.2 3.2 2.3 2.3 0 1 0 1.6 2.7l5.1 5.1a2.3 2.3 0 1 0 2.7 1.6 2.3 2.3 0 1 0 3.2-3.2 2.3 2.3 0 1 0-1.6-2.7L10.9 8a2.3 2.3 0 1 0-2.7-1.6z",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  hanger: "M12 7a2 2 0 1 1 2-2c0 1-2 1.5-2 3M12 8 3 15h18z",
  coin: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9a4 4 0 1 0 0 6M7.5 11h6M7.5 13.5h6",
  heart: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z",
  glass: "M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v7M8 21h8",
  city: "M3 21V9h6v12M9 21V4h8v17M17 21v-9h4v9M12 8h2M12 12h2M12 16h2",
  anchor: "M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 7v14M7 11h10M4 14c0 4 3.5 7 8 7s8-3 8-7",
  sail: "M12 3v15M12 3l7 12h-7M12 6 5 15h7M3 18h18l-2 3H5z",
  wheat: "M12 21V8M12 8c-2-1-3-3-3-5 2 0 3 2 3 5zM12 8c2-1 3-3 3-5-2 0-3 2-3 5zM12 13c-2-1-3-3-3-5M12 13c2-1 3-3 3-5M12 18c-2-1-3-3-3-5M12 18c2-1 3-3 3-5",
  pine: "M12 2l6 9h-3l4 6H5l4-6H6zM12 17v5",
  masks: "M3 4h8v6a4 4 0 0 1-8 0zM13 8h8v6a4 4 0 0 1-8 0zM6 7h.01M8 7h.01M16 11h.01M18 11h.01",
  briefcase: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  crown: "M3 18h18M4 18 3 7l5 4 4-7 4 7 5-4-1 11z",
  diamond: "M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 18M15 3l-3 18",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z",
  handshake: "M2 12l4-4 4 2 3-2 4 1 5 3M6 8l5 9 2-1M10 15l2 2 2-1M14 14l2 2 2-1 2-3",
  bug: "M8 9h8v6a4 4 0 0 1-8 0zM9 6a3 3 0 0 1 6 0v3H9zM3 13h5M16 13h5M4 8l4 2M20 8l-4 2M4 19l4-2M20 19l-4-2",
  trash: "M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3",
  snow: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2",
  ruler: "M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2",
  dna: "M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M8 7h8M8 17h8",
  scroll: "M8 3h11v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2h11v2a3 3 0 0 0 3 3M8 3a3 3 0 0 0-3 3v10M11 8h5M11 12h5",
  music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  home: "M3 11 12 3l9 8M5 9v12h14V9M10 21v-6h4v6",
  apple: "M12 7c-2-1.5-7-1-7 5 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-6-5-6.5-7-5zM12 7c0-2 1-3.5 3-4",
  paw: "M12 20c-3 0-5-1.5-5-3.5S9.5 12 12 12s5 2.5 5 4.5-2 3.5-5 3.5zM6 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM14.5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  wrench: "M14.5 6.5a4.5 4.5 0 0 0 5.8 5.8L13 19.6a2.1 2.1 0 0 1-3-3L17.3 9.3",
  grad: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6",
  play: "M7 4l13 8-13 8z",
  dot: "f:M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
  back: "M10 17l-5-5 5-5M5 12h11a4 4 0 0 1 4 4v2",
  cake: "M4 21h16M5 21v-7h14v7M5 17c2 1.5 4.5 1.5 7 0s5-1.5 7 0M12 14v-3M12 8a1.5 1.5 0 0 1-1.5-1.5C10.5 5 12 3 12 3s1.5 2 1.5 3.5A1.5 1.5 0 0 1 12 8z",
  hr: ["M4 4h16v16H4z", "f:M4 4h8v8H4zM12 12h8v8h-8z"]
};
// emoji → ikona ("" = ukloni)
const E = {
  "📅":"calendar","🗓":"calendar","📆":"calendar","👤":"user","🧑":"user","👥":"users","🏆":"trophy","🥇":"medal","🥈":"medal","🥉":"medal","🏅":"medal","🎖":"medal",
  "🎯":"target","🧠":"brain","🔥":"fire","🎲":"shuffle","🔗":"link","⛓":"link","⚔":"swords","🔁":"repeat","🔄":"repeat","🗺":"map","🧭":"compass",
  "⏱":"timer","⏰":"timer","🕒":"timer","⌛":"timer","⏳":"timer","📤":"share","🏁":"finish","🌍":"globe","🌎":"globe","🌏":"globe","🇪🇺":"globe","🇬🇧":"text",
  "✅":"checkc","☑":"checkc","❌":"x","🌱":"sprout","🌿":"leaf","💡":"bulb","⚡":"bolt","💪":"bolt","🏃":"bolt","🔍":"search","🔎":"search","➕":"plus",
  "🏛":"landmark","📚":"books","📖":"book","📍":"pin","⚠":"warn","🔤":"text","🔡":"text","🗣":"speech","👩‍🏫":"teacher","🧑‍🏫":"teacher","🏳":"flag","🚩":"flag",
  "🎄":"tree","🌲":"pine","⚖":"scale","📲":"phone","📱":"phone","📊":"chart","📈":"chart","⏭":"skip","⛶":"expand","🔊":"sound","🔈":"sound","🔇":"mute",
  "🖼":"image","✨":"sparkle","🎉":"sparkle","🎊":"sparkle","🌟":"star","⭐":"star","🎨":"palette","⚽":"ball","🤾":"ball","🏀":"basket","🔬":"flask","🔭":"microscope",
  "🧪":"flask","⚗":"flask","🎬":"film","📺":"tv","🎮":"game","🕹":"game","🏰":"castle","🧩":"puzzle","🎒":"bag","✍":"pencil","✏":"pencil","🖋":"pencil","📝":"pencil",
  "🔢":"hash","👆":"pointer","👍":"check","💯":"check","🔒":"lock","📄":"doc","📋":"doc","📜":"scroll","✉":"mail","📧":"mail","❓":"question","🤔":"question",
  "💾":"save","🍽":"plate","🧸":"star","💍":"ring","🦸":"star","🌌":"rocket","🚀":"rocket","🏎":"car","🚗":"car","🐉":"dragon","🛡":"shield","🐣":"egg",
  "💻":"laptop","🦖":"bone","🎤":"mic","👗":"hanger","👕":"hanger","💶":"coin","💰":"coin","🩺":"heart","🫀":"heart","❤":"heart","🍷":"glass","🏙":"city",
  "⛵":"sail","🚢":"anchor","⚓":"anchor","🌾":"wheat","🎭":"masks","💼":"briefcase","👀":"eye","👑":"crown","💎":"diamond","☀":"sun","🏝":"sun","🌙":"moon",
  "🤝":"handshake","🐞":"bug","🗑":"trash","❄":"snow","📐":"ruler","🧬":"dna","🎵":"music","🎶":"music","🏠":"home","🍎":"apple","🍐":"apple","🐾":"paw","🐶":"paw",
  "🔧":"wrench","🛠":"wrench","🎓":"grad","💭":"speech","🔮":"sparkle","🇭🇷":"hr","🟢":"dot","🟡":"dot","🔴":"dot","↩":"back","▶":"play",
  "😲":"eye","😅":"","🙂":"","😊":"","👋":"","🙌":"","📌":"pin","🎁":"star","🎂":"cake","🥂":"glass","🏢":"city","🏫":"grad","👨‍👩‍👧":"users","👨‍👩‍👧‍👦":"users","🎈":"sparkle"
};
const DOT = {"🟢":"#3fae6a","🟡":"#d9a520","🔴":"#d4434b"};
const SKIP = "#options, .q, .emo, .vq, .vbody, .kq, .clue, .clues, .wgrid, .kgrid, .wrow, .tiles, [data-noico], script, style, textarea, input, select, svg, code, title";
const RX = /(^|[\s„“"(])((?:[\u{1F1E6}-\u{1F1FF}]{2})|(?:[⌀-⏿☀-➿⬀-⯿\u{1F000}-\u{1FAFF}]️?(?:‍[☀-➿\u{1F000}-\u{1FAFF}]️?)*))(?=\s|$|[.,:;!?)])/gu;
const EMO = /[\u{1F1E6}-\u{1F1FF}⌀-⏿☀-➿⬀-⯿\u{1F000}-\u{1FAFF}]/u;
// samo „pravi” emoji simboli; obični znakovi kao ✓ ✕ ★ ← → ostaju tekst
const KEEP = new Set(["✓","✕","✔","✗","★","☆","⌫","⬜","🟩","🟨","🟥","🟦","⬛"]);

function svg(name, emo){
  const d = P[name]; if(!d) return null;
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ic ic-" + name);
  (Array.isArray(d) ? d : [d]).forEach(x => {   // ikona može imati i crtu i ispunu (npr. šahovnica)
    const p = document.createElementNS(NS, "path");
    if(x.startsWith("f:")){ p.setAttribute("d", x.slice(2)); p.setAttribute("class", "icf"); if(DOT[emo]) p.style.fill = DOT[emo]; }
    else p.setAttribute("d", x);
    s.append(p);
  });
  return s;
}
function fixText(node){
  const t = node.nodeValue; if(!t || !EMO.test(t)) return;
  let m, last = 0, frag = null; RX.lastIndex = 0;
  while((m = RX.exec(t))){
    const emo = m[2].replace(/️/g, "");
    if(KEEP.has(emo)) continue;
    // niz emojija jedan do drugog (npr. rezultat 🟩🟨) ostaje kakav jest
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 2);
    if(EMO.test(after.trim().slice(0, 1))) continue;
    const name = E[emo];
    if(name === undefined) continue;   // nepoznat emoji: ostavi
    frag = frag || document.createDocumentFragment();
    frag.append(document.createTextNode(t.slice(last, m.index + m[1].length)));
    if(name){ const s = svg(name, emo); if(s) frag.append(s); }
    last = m.index + m[0].length;
    if(!name && t[last] === " ") last++;
  }
  if(!frag) return;
  let rest = t.slice(last);
  if(rest.startsWith(" ") && frag.lastChild && frag.lastChild.nodeType === 1) rest = rest.slice(1);   // razmak nakon ikone daje CSS
  frag.append(document.createTextNode(rest));
  node.parentNode.replaceChild(frag, node);
}
// u padajućem izborniku ikona ne stane: emoji na početku samo se uklanja
function stripOptions(root){
  (root.matches && root.matches("option") ? [root] : root.querySelectorAll ? root.querySelectorAll("option") : []).forEach(o => {
    const t = o.textContent, n = t.replace(/^\s*(?:[\u{1F1E6}-\u{1F1FF}]{2}|[\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\u{1F000}-\u{1FAFF}]\uFE0F?(?:\u200D[\u2600-\u27BF\u{1F000}-\u{1FAFF}]\uFE0F?)*)\s*/u, "");
    if(n !== t) o.textContent = n;
  });
}
function scan(root){
  if(!root || root.nodeType !== 1 && root.nodeType !== 11) return;
  stripOptions(root);
  if(root.nodeType === 1 && root.closest && root.closest(SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => {
    const p = n.parentElement; if(!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
    return EMO.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }});
  const list = []; while(w.nextNode()) list.push(w.currentNode);
  list.forEach(fixText);
}
let pending = new Set(), raf = 0;
function flush(){ raf = 0; const roots = [...pending]; pending.clear(); roots.forEach(r => { if(r && r.isConnected) scan(r); }); }
function queue(n){ pending.add(n.nodeType === 3 ? n.parentElement : n); if(!raf) raf = requestAnimationFrame(flush); }
document.addEventListener("DOMContentLoaded", () => {
  scan(document.body);
  new MutationObserver(ms => ms.forEach(m => {
    if(m.type === "characterData") queue(m.target);
    else m.addedNodes.forEach(n => { if(n.nodeType === 1 || n.nodeType === 3) queue(n); });
  })).observe(document.body, {childList: true, subtree: true, characterData: true});
});
window.KV = Object.assign(window.KV || {}, {ikone: {scan, svg, P, E}});
})();
