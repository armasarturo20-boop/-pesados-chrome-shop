/* ════════════════════════════════════════════════════════════
   PESADOS CHROME SHOP — Main JS v2.0 (E-Commerce)
   ════════════════════════════════════════════════════════════ */

(function() {
'use strict';

// ─── CONFIG ───────────────────────────────────────────────
const SHEET_ID = '1CwvqEl6UHd-3q6xOtSkio80ByVBljVu-BRhZBU2fWo0';
const SHEET_NAME = 'productos';
const WA_NUMBER = '50252161532';
const BOT_URL = 'https://script.google.com/macros/d/YOUR_BOT_DEPLOY_ID/usercurrentapp'; // Reemplaza con tu URL de deploy
const PRODUCTS_PER_PAGE = 24;
const SHIPPING_COST = 40;

function updateHeroStats() {
  var prodCount = allProducts.length;
  var brands = {};
  allProducts.forEach(function(p) { brands[p.marca] = true; });
  var brandCount = Object.keys(brands).length;
  
  var prodStat = document.querySelector('.hero-stat:nth-child(1) .hero-stat-number');
  var brandStat = document.querySelector('.hero-stat:nth-child(2) .hero-stat-number');
  
  if (prodStat) prodStat.setAttribute('data-count', prodCount);
  if (brandStat) brandStat.setAttribute('data-count', brandCount);
}

// ─── STATE ────────────────────────────────────────────────
let allProducts = [];
let filteredProducts = [];
let displayedCount = 0;
let cart = JSON.parse(localStorage.getItem('pesados_cart') || '[]');
let modalQty = 1;
let currentProduct = null;

// ─── HELPERS ──────────────────────────────────────────────
function handleImgError(img) {
  if (!img.dataset.st) {
    img.dataset.st = '1';
    img.src = img.dataset.jpg;
  } else if (img.dataset.st === '1') {
    img.dataset.st = '2';
    img.src = img.dataset.png;
  } else if (img.dataset.st === '2') {
    img.dataset.st = '3';
    var iconName = img.dataset.icon || 'package';
    img.outerHTML = '<div class="product-card-placeholder"><i data-lucide="' + iconName + '"></i><span class="no-img-label">Imagen no disponible</span></div>';
    if (window.lucide) window.lucide.createIcons();
  }
}
window.handleImgError = handleImgError;

function extractPrice(nombre) {
  var m = nombre.match(/Q([\d,]+\.?\d*)/);
  if (m) return parseFloat(m[1].replace(/,/g, ''));
  // Si no hay precio en el nombre, buscar solo números al final
  var m2 = nombre.match(/(\d+)[\s\.]*$/);
  if (m2) return parseFloat(m2[1]);
  return 0; // Se mantendrá en 0 si no se encuentra nada
}

function cleanName(nombre) {
  return nombre.replace(/\s*-\s*Q[\d,\.]+\s*$/i, '').trim();
}

function formatQ(n) {
  return 'Q' + n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function normalizeCategory(nombre, catRaw) {
  var c = (catRaw || '').toLowerCase().trim();
  var clean = ['silvines','loderas','bocinas','espejos','escapes','iluminacion','aros','timones','antenas','persianas','bumper','general'];
  if (clean.indexOf(c) !== -1) return c;
  var n = nombre.toLowerCase();
  if (/silvin/i.test(n)) return 'silvines';
  if (/lodera|guardafango|salpicadera/i.test(n)) return 'loderas';
  if (/bocina|basuri/i.test(n)) return 'bocinas';
  if (/espejo|retrovisor/i.test(n)) return 'espejos';
  if (/escape|punta de escape|chimbo/i.test(n)) return 'escapes';
  if (/led|lampara|neblinera|barra.*led|iluminac|pide\s?via/i.test(n)) return 'iluminacion';
  if (/\baro\b|rines|plato/i.test(n)) return 'aros';
  if (/timon|volante/i.test(n)) return 'timones';
  if (/antena/i.test(n)) return 'antenas';
  if (/persiana/i.test(n)) return 'persianas';
  if (/bomper|bumper|spoiler|defensa/i.test(n)) return 'bumper';
  if (/logo|emblema/i.test(n)) return 'logos';
  if (/tapon/i.test(n)) return 'tapones';
  if (/cachete|filete|cobertor|bisel|marco/i.test(n)) return 'cromados';
  if (/mosquetero|matamosco|vicera/i.test(n)) return 'proteccion';
  return 'accesorios';
}

function normalizeBrand(marca, nombre) {
  var m = (marca || '').trim();
  if (m && m !== 'Universal / Genérico' && m !== '') return m;
  var n = nombre.toLowerCase();
  if (/freightliner|freigthliner|fhl|columbia|century|cascadia|argosy|fld|coronado|m2/i.test(n)) return 'Freightliner';
  if (/kenworth|\bkw\b|t680|t660|t600|w900|t800/i.test(n)) return 'Kenworth';
  if (/international|\binter\b|prostar|prosleeper|durastar|workstar|4300|4900|lonestar|paystar/i.test(n)) return 'International';
  if (/hino/i.test(n)) return 'Hino';
  if (/volvo|\bvnl\b|\bvnm\b/i.test(n)) return 'Volvo';
  if (/isuzu|\bnpr\b|\bnqr\b/i.test(n)) return 'Isuzu';
  if (/nissan|ud\s/i.test(n)) return 'Nissan UD';
  if (/mack/i.test(n)) return 'Mack';
  if (/\bjac\b/i.test(n)) return 'JAC';
  if (/ford/i.test(n)) return 'Ford';
  if (/mitsubishi|canter/i.test(n)) return 'Mitsubishi';
  if (/mercedes|mercedez/i.test(n)) return 'Mercedes';
  if (/peterbilt/i.test(n)) return 'Peterbilt';
  return 'Universal';
}

function getStockInfo(qty) {
  var q = parseInt(qty) || 0;
  if (q <= 0) return { text: 'Agotado', cls: 'stock-out', dot: '#EF4444' };
  if (q <= 3) return { text: q + ' disponibles', cls: 'stock-low', dot: '#FACC15' };
  return { text: 'En existencia', cls: 'stock-in', dot: '#22C55E' };
}

var CAT_ICONS = {
  silvines: 'zap', loderas: 'shield', bocinas: 'megaphone', espejos: 'square',
  escapes: 'wind', iluminacion: 'sparkles', aros: 'disc', timones: 'circle-dashed',
  antenas: 'radio', persianas: 'grid', bumper: 'truck', logos: 'tag',
  tapones: 'nut', cromados: 'sparkles', proteccion: 'shield-check', accesorios: 'wrench',
  general: 'package'
};

// Emojis para las pastillas de categoría
var CAT_EMOJIS = {
  silvines: '⚡', loderas: '🛡️', bocinas: '📯', espejos: '🪞',
  escapes: '💨', iluminacion: '💡', aros: '🔵', timones: '🎡',
  antenas: '📡', persianas: '🪟', bumper: '🚛', logos: '🏷️',
  tapones: '🔩', cromados: '✨', proteccion: '🔒', accesorios: '🔧',
  general: '📦'
};

// Nombres en español para cada categoría
var CAT_LABELS = {
  silvines: 'Silvines', loderas: 'Loderas', bocinas: 'Bocinas', espejos: 'Espejos',
  escapes: 'Escapes', iluminacion: 'Iluminación', aros: 'Aros', timones: 'Timones',
  antenas: 'Antenas', persianas: 'Persianas', bumper: 'Bumper', logos: 'Logos',
  tapones: 'Tapones', cromados: 'Cromados', proteccion: 'Protección', accesorios: 'Accesorios',
  general: 'General'
};

// ─── SINÓNIMOS Y ERRORES COMUNES DE BÚSqueda ─────────────────────────────
var SYNONYMS = {
  // — Freightliner (el más equivocado) —
  'frayliner':    'freightliner',
  'fraitliner':   'freightliner',
  'freitliner':   'freightliner',
  'freitlainer':  'freightliner',
  'fraytliner':   'freightliner',
  'fraylainer':   'freightliner',
  'fraitlainer':  'freightliner',
  'freightlaner': 'freightliner',
  'freightlinr':  'freightliner',
  'freiltliner':  'freightliner',
  'freightliner': 'freightliner',
  'fraylineer':   'freightliner',
  'fraightliner': 'freightliner',
  'freigthliner': 'freightliner',
  'fhl':          'freightliner',
  'frl':          'freightliner',
  // — Kenworth —
  'kenword':   'kenworth',
  'kenwort':   'kenworth',
  'kenwoter':  'kenworth',
  'kenwroth':  'kenworth',
  'kenworhth': 'kenworth',
  'kenworht':  'kenworth',
  'kenwoth':   'kenworth',
  'kwkenworth':'kenworth',
  'kw':        'kenworth',
  // — International —
  'internasional':  'international',
  'internacionl':   'international',
  'internaiconal':  'international',
  'internacional':  'international',
  'internatonal':   'international',
  'internatioanl':  'international',
  'inter':          'international',
  // — Hino —
  'fino':  'hino',
  'himo':  'hino',
  'hinos': 'hino',
  // — Peterbilt —
  'peterbild':  'peterbilt',
  'peterbildt': 'peterbilt',
  'petervil':   'peterbilt',
  'peterbit':   'peterbilt',
  'petrerbilt': 'peterbilt',
  'peter':      'peterbilt',
  'pb':         'peterbilt',
  // — Volvo —
  'bolbo':  'volvo',
  'bolvo':  'volvo',
  'volbo':  'volvo',
  'volbvo': 'volvo',
  // — Isuzu —
  'isusu':   'isuzu',
  'isushu':  'isuzu',
  'isush':   'isuzu',
  'izuzu':   'isuzu',
  'izusu':   'isuzu',
  'isusu':   'isuzu',
  'isuzhu':  'isuzu',
  // — Nissan UD / UD —
  'nisan':     'nissan',
  'nisam':     'nissan',
  'nisans':    'nissan',
  'ud':        'nissan',
  // — Mack —
  'macs': 'mack',
  'mac':  'mack',
  'mak':  'mack',
  // — Mercedes / Freightliner Mercedes —
  'mersedes':  'mercedes',
  'mercedez':  'mercedes',
  'mersedez':  'mercedes',
  'merced':    'mercedes',
  'mersedis':  'mercedes',
  // — Mitsubishi / Canter —
  'mitsubichi': 'mitsubishi',
  'mitsubishy': 'mitsubishi',
  'mitsubichi': 'mitsubishi',
  'mitsu':      'mitsubishi',
  'canter':     'mitsubishi',
  'kanter':     'mitsubishi',
  // — JAC —
  'yac':  'jac',
  'jak':  'jac',
  // — Ford —
  'fod': 'ford',
  // — Scania —
  'escania': 'scania',
  'scannia': 'scania',
  // — Categorías (errores comunes) —
  'silbines':   'silvines',
  'silvinas':   'silvines',
  'silvins':    'silvines',
  'silvins':    'silvines',
  'sivines':    'silvines',
  'silvins':    'silvines',
  'faro':       'silvines',
  'faros':      'silvines',
  'silvin':     'silvines',
  'silbine':    'silvines',
  'lodera':     'lodera',
  'loderita':   'lodera',
  'loderas':    'lodera',
  'guardafango':'loderas',
  'guarda':     'loderas',
  'salpicadera':'loderas',
  'salpicaderas':'loderas',
  'faldones':   'loderas',
  'faldon':     'loderas',
  'bocina':     'bocinas',
  'basuri':     'bocinas',
  'basoori':    'bocinas',
  'basonri':    'bocinas',
  'claxon':     'bocinas',
  'claxones':   'bocinas',
  'pito':       'bocinas',
  'pitos':      'bocinas',
  'trompeta':   'bocinas',
  'espejo':     'espejos',
  'retrovisor': 'espejos',
  'retro':      'espejos',
  'retrovisores':'espejos',
  'escape':     'escapes',
  'chimbo':     'escapes',
  'chimney':    'escapes',
  'pipa':       'escapes',
  'tubos':      'escapes',
  'tubo':       'escapes',
  'luces':      'iluminacion',
  'luz':        'iluminacion',
  'led':        'iluminacion',
  'lampara':    'iluminacion',
  'lamparas':   'iluminacion',
  'neblinera':  'iluminacion',
  'neblineras': 'iluminacion',
  'barras':     'iluminacion',
  'barra':      'iluminacion',
  'pidevia':    'iluminacion',
  'nebli':      'iluminacion',
  'rin':        'aros',
  'rines':      'aros',
  'aro':        'aros',
  'plato':      'aros',
  'platos':     'aros',
  'llanta':     'aros',
  'hubcap':     'aros',
  'timon':      'timones',
  'volante':    'timones',
  'volantes':   'timones',
  'timones':    'timones',
  'antena':     'antenas',
  'persiana':   'persianas',
  'grill':      'persianas',
  'grilla':     'persianas',
  'mascara':    'persianas',
  'bumpers':    'bumper',
  'bomper':     'bumper',
  'bomperes':   'bumper',
  'defensa':    'bumper',
  'defensas':   'bumper',
  'spoiler':    'bumper',
  'fascia':     'bumper',
  'cromo':      'cromados',
  'cromado':    'cromados',
  'mosquetero': 'proteccion',
  'matamosco':  'proteccion',
  'vicera':     'proteccion',
  'visera':     'proteccion',
  'logo':       'logos',
  'emblema':    'logos',
  'emblemas':   'logos',
  'tapon':      'tapones',
  'tapas':      'tapones',
  // — Modelos más buscados (abreviaciones/errores) —
  'cascadia':   'cascadia',
  'cascaida':   'cascadia',
  'cascaida':   'cascadia',
  'casacadia':  'cascadia',
  'columbia':   'columbia',
  'fld':        'fld',
  'argosy':     'argosy',
  'coranado':   'coronado',
  'conrado':    'coronado',
  't680':       't680',
  't660':       't660',
  't600':       't600',
  'w900':       'w900',
  't800':       't800',
  'prostar':    'prostar',
  'prosleeper': 'prostar',
  'lonestar':   'lonestar',
  'vnl':        'vnl',
  'npr':        'npr',
  'nqr':        'nqr',
  'cristo':     'jesus',
  'dios':       'jesus'
};

// ─── DATA LOADING ─────────────────────────────────────────
function loadProducts() {
  var cached = sessionStorage.getItem('pesados_products');
  if (cached) {
    try {
      allProducts = JSON.parse(cached);
      onProductsLoaded();
      return;
    } catch(e) { /* fallthrough */ }
  }

  var url = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:json&sheet=' + SHEET_NAME;
  var fallbackUrl = 'js/productos.json';

  var controller = new AbortController();
  var timeoutId = setTimeout(function() { controller.abort(); }, 8000); // 8 second timeout

  fetch(url, { signal: controller.signal })
    .then(function(r) { return r.text(); })
    .then(function(text) {
      clearTimeout(timeoutId);
      processProductJson(text);
    })
    .catch(function(err) {
      console.warn('Intento a Google Sheets falló/tiempo de espera, intentando caché local. Causa:', err.message);
      // Fallback a versión local offline
      fetch(fallbackUrl)
        .then(function(r) { return r.text(); })
        .then(function(text) {
          processProductJson(text);
        })
        .catch(function(errFallback) {
          console.error('Error cargando productos local y online:', errFallback);
          document.getElementById('productsGrid').innerHTML =
            '<div class="no-results"><div class="no-results-icon">⚠️</div><div class="no-results-text">Error conectando al inventario</div><p style="color:var(--cromo-oscuro)">Hubo un problema de conexión.</p></div>';
        });
    });
}

function processProductJson(text) {
  var json = text;
  // Limpiar wrapper de Google Sheets si existe
  if (text.indexOf('setResponse') !== -1) {
    json = text.replace(/^[^(]*\(/, '').replace(/\);?\s*$/, '');
  }
  
  try {
    var data = JSON.parse(json);
    var rows = data.table ? data.table.rows : []; 
    allProducts = [];
    
    for (var i = 0; i < rows.length; i++) {
      var cells = rows[i].c;
      if (!cells) continue;
      var nombre = (cells[0] && cells[0].v) || '';
      if (!nombre) continue;
      var imgUrl = (cells[1] && cells[1].v) || '';
      if (imgUrl.indexOf('drive.google.com') !== -1) {
        var match = imgUrl.match(/id=([a-zA-Z0-9_-]+)/);
        if (match) {
          imgUrl = 'https://lh3.googleusercontent.com/d/' + match[1];
        }
      }
      var productoUrl = (cells[2] && cells[2].v) || '';
      var marca = (cells[3] && cells[3].v) || '';
      var modelo = (cells[4] && cells[4].v) || '';
      var existencia = (cells[5] && cells[5].v) || 0;
      var catRaw = (cells[6] && cells[6].v) || '';

      var price = extractPrice(nombre);
      // No saltar productos sin precio, solo poner 0 o manejarlo
      
      // Sanitizar modelo para nombres de archivo locales
      // Evitamos encodeURIComponent completo porque a veces rompe rutas locales con espacios
      var cleanModelo = modelo ? String(modelo).trim() : '';
      
      allProducts.push({
        id: modelo || ('prod_' + i),  // Usa modelo como ID (sincronizado con bot), fallback a índice
        nombreRaw: nombre,
        nombre: cleanName(nombre),
        precio: price,
        imagen: imgUrl,
        imgJpg: 'img/productos/' + cleanModelo + '.jpg',
        imgPng: 'img/productos/' + cleanModelo + '.png',
        url: productoUrl,
        marca: normalizeBrand(marca, nombre),
        modelo: modelo,
        existencia: parseInt(existencia) || 0,
        categoria: normalizeCategory(nombre, catRaw)
      });
    }

    // Actualizar estadísticas del hero dinámicamente
    updateHeroStats();
    
    sessionStorage.setItem('pesados_products', JSON.stringify(allProducts));
    onProductsLoaded();
  } catch(e) {
    console.error('Parsing JSON error:', e);
    document.getElementById('productsGrid').innerHTML =
        '<div class="no-results"><div class="no-results-icon">⚠️</div><div class="no-results-text">Error de lectura de inventario</div><p style="color:var(--cromo-oscuro)">Los datos de la tabla son incompatibles.</p></div>';
  }
}

function onProductsLoaded() {
  populateFilters();
  applyFilters();
  updateCartUI();
}

// ─── FILTERS ──────────────────────────────────────────────
function populateFilters() {
  var cats = {}, brands = {};
  for (var i = 0; i < allProducts.length; i++) {
    var p = allProducts[i];
    cats[p.categoria] = (cats[p.categoria] || 0) + 1;
    brands[p.marca] = (brands[p.marca] || 0) + 1;
  }

  var catSelect = document.getElementById('filterCategory');
  var quickSelect = document.getElementById('quickFilters');
  catSelect.innerHTML = '<option value="">Todas las categorías</option>';
  quickSelect.innerHTML = '';

  var sortedCats = Object.keys(cats).sort(function(a, b) { return cats[b] - cats[a]; }); // Sort by popularity

  // Add "All" chip
  var allPill = document.createElement('div');
  allPill.className = 'filter-pill active';
  allPill.innerHTML = '✨ Todos';
  allPill.onclick = function() { selectQuickFilter('', allPill); };
  quickSelect.appendChild(allPill);

  for (var c = 0; c < sortedCats.length; c++) {
    var catName = sortedCats[c];
    var emoji = CAT_EMOJIS[catName] || '📦';
    var label = CAT_LABELS[catName] || (catName.charAt(0).toUpperCase() + catName.slice(1));

    // Add to hidden Select (for JS compatibility)
    var opt = document.createElement('option');
    opt.value = catName;
    opt.textContent = emoji + ' ' + label + ' (' + cats[catName] + ')';
    catSelect.appendChild(opt);

    // Add as Pill button
    if (c < 14) {
      var pill = document.createElement('div');
      pill.className = 'filter-pill';
      pill.dataset.cat = catName;
      pill.innerHTML = emoji + ' ' + label + ' <span class="pill-count">' + cats[catName] + '</span>';
      pill.onclick = (function(cn, p) {
        return function() { selectQuickFilter(cn, p); };
      })(catName, pill);
      quickSelect.appendChild(pill);
    }
  }

  var brandSelect = document.getElementById('filterBrand');
  brandSelect.innerHTML = '<option value="">Todas las marcas</option>';
  var sortedBrands = Object.keys(brands).sort();
  for (var b = 0; b < sortedBrands.length; b++) {
    var opt2 = document.createElement('option');
    opt2.value = sortedBrands[b];
    opt2.textContent = sortedBrands[b] + ' (' + brands[sortedBrands[b]] + ')';
    brandSelect.appendChild(opt2);
  }
}

function selectQuickFilter(catName, pill) {
  document.querySelectorAll('.filter-pill').forEach(function(p) { p.classList.remove('active'); });
  pill.classList.add('active');
  document.getElementById('filterCategory').value = catName;
  applyFilters();
}


function applyFilters() {
  var rawSearch = (document.getElementById('searchInput').value || '').toLowerCase().trim();
  
  // Función auxiliar para quitar acentos y tildes
  var removeAccents = function(s) { 
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); 
  };
  rawSearch = removeAccents(rawSearch);
  
  var cat = document.getElementById('filterCategory').value;
  var brand = document.getElementById('filterBrand').value;
  var stockOnly = document.getElementById('filterStock').classList.contains('active');

  // Normalizar cada término de búsqueda usando el mapa de sinónimos
  var terms = rawSearch ? rawSearch.split(/\s+/).map(function(t) {
    return SYNONYMS[t] || t;
  }) : [];

  filteredProducts = allProducts.map(function(p) {
    p.filterScore = 0; // Puntaje de relevancia para la búsqueda
    return p;
  }).filter(function(p) {
    if (cat && p.categoria !== cat) return false;
    if (brand && p.marca !== brand) return false;
    if (stockOnly && p.existencia <= 0) return false;
    
    if (terms.length > 0) {
      var haystack = removeAccents((p.nombre + ' ' + p.marca + ' ' + p.modelo + ' ' + p.categoria + ' ' + (p.searchExtra || '')).toLowerCase());
      var matchCount = 0;
      for (var t = 0; t < terms.length; t++) {
        // Buscar el término en el haystack (si encuentra suma puntos)
        if (haystack.indexOf(terms[t]) !== -1) {
          matchCount++;
        }
      }
      // Si no coincide NINGUNA palabra de la búsqueda, ocultar. (Búsqueda flexible OR)
      if (matchCount === 0) return false;
      p.filterScore = matchCount;
    } else {
      p.filterScore = 1;
    }
    return true;
  });

  // ─── SORTING ───────────
  filteredProducts.sort(function(a, b) {
    // 1. Relevancia de búsqueda (los que tienen más palabras coincidentes van primero)
    if (b.filterScore !== a.filterScore) return b.filterScore - a.filterScore;
    // 2. Tienen imagen vs Placeholder
    var scoreA = a.imagen ? 2 : (a.modelo ? 1 : 0);
    var scoreB = b.imagen ? 2 : (b.modelo ? 1 : 0);
    if (scoreA !== scoreB) return scoreB - scoreA;
    // 3. Existencias
    if (a.existencia !== b.existencia) return b.existencia - a.existencia;
    return 0;
  });

  // Hide banner if there are any active filters or search terms
  var banner = document.getElementById('howToBuyBanner');
  if (banner) {
    if (terms.length > 0 || cat || brand || stockOnly) {
      banner.style.display = 'none';
    } else {
      banner.style.display = 'block';
    }
  }

  displayedCount = 0;
  document.getElementById('productsGrid').innerHTML = '';
  renderMore();
}

// ─── RENDER ───────────────────────────────────────────────
function renderMore() {
  var grid = document.getElementById('productsGrid');
  var end = Math.min(displayedCount + PRODUCTS_PER_PAGE, filteredProducts.length);

  if (filteredProducts.length === 0) {
    grid.innerHTML = '<div class="no-results"><div class="no-results-icon">🔍</div><div class="no-results-text">No se encontraron productos</div><p style="color:var(--cromo-oscuro)">Intenta con otra búsqueda o filtro</p></div>';
    document.getElementById('loadMoreWrap').style.display = 'none';
    document.getElementById('resultsCount').innerHTML = '<strong>0</strong> productos encontrados';
    return;
  }

  for (var i = displayedCount; i < end; i++) {
    var p = filteredProducts[i];
    var stock = getStockInfo(p.existencia);
    var iconName = CAT_ICONS[p.categoria] || 'package';

    var card = document.createElement('div');
    card.className = 'product-card';
    card.dataset.idx = p.id;

    var fallbackIcon = '<div class="product-card-placeholder"><i data-lucide="' + iconName + '"></i></div>';
    var imgHtml = '';
    
    var startSrc = p.imagen ? p.imagen : (p.modelo ? p.imgJpg : '');

    if (startSrc) {
      imgHtml = '<img src="' + startSrc + '" alt="' + p.nombre + '" loading="lazy" ' +
                'data-jpg="' + p.imgJpg + '" data-png="' + p.imgPng + '" data-icon="' + iconName + '" ' +
                'onerror="handleImgError(this)">';
    } else {
      imgHtml = fallbackIcon;
    }

    card.innerHTML =
      '<div class="product-card-img">' +
        imgHtml +
        '<span class="product-card-stock ' + stock.cls + '">' + stock.text + '</span>' +
      '</div>' +
      '<div class="product-card-body">' +
        '<span class="product-card-cat">' + p.categoria + '</span>' +
        '<div class="product-card-name">' + p.nombre + '</div>' +
        '<div class="product-card-meta">' +
          '<span class="product-card-price">' + formatQ(p.precio) + '</span>' +
          (p.existencia > 0 ? '<button class="product-card-add" data-id="' + p.id + '" title="Agregar al carrito">+</button>' : '') +
        '</div>' +
      '</div>';

    grid.appendChild(card);
  }
  displayedCount = end;

  // Results count
  document.getElementById('resultsCount').innerHTML =
    'Mostrando <strong>' + displayedCount + '</strong> de <strong>' + filteredProducts.length + '</strong> productos';

  // Load more button
  var wrap = document.getElementById('loadMoreWrap');
  if (displayedCount < filteredProducts.length) {
    wrap.style.display = 'block';
  }
  
  // Finalizar carga: Inicializar Iconos
  if (window.lucide) window.lucide.createIcons();
}

// ─── PRODUCT MODAL ────────────────────────────────────────
function openModal(productId) {
  var p = allProducts.find(function(x) { return x.id === productId; });
  if (!p) return;
  currentProduct = p;
  modalQty = 1;

  var modal = document.getElementById('productModal');
  var stock = getStockInfo(p.existencia);
  var iconName = CAT_ICONS[p.categoria] || 'package';

  document.getElementById('modalCat').textContent = p.categoria;
  document.getElementById('modalName').textContent = p.nombre;
  document.getElementById('modalSku').textContent = 'SKU: ' + p.modelo + ' · ' + p.marca;
  document.getElementById('modalPrice').textContent = formatQ(p.precio);
  document.getElementById('modalStock').innerHTML =
    '<span class="modal-stock-dot" style="background:' + stock.dot + '"></span> ' + stock.text + (p.existencia > 0 ? ' (' + p.existencia + ' unidades)' : '');
  document.getElementById('modalQtyValue').textContent = '1';

  var imgContainer = document.getElementById('modalImg');
  var fallbackIcon = '<div class="modal-img-placeholder"><i data-lucide="' + iconName + '"></i></div>';
  var startSrc = p.imagen ? p.imagen : (p.modelo ? p.imgJpg : '');

  if (startSrc) {
    imgContainer.innerHTML = '<img src="' + startSrc + '" alt="' + p.nombre + '" loading="lazy" class="product-img" ' +
                             'data-jpg="' + p.imgJpg + '" data-png="' + p.imgPng + '" data-icon="' + iconName + '" ' +
                             'onerror="handleImgError(this)">';
  } else {
    imgContainer.innerHTML = fallbackIcon;
  }

  // WhatsApp link (hidden, as we want users to use the cart)
  var waText = 'Hola! Vi en su página el producto: *' + p.nombre + '* (SKU: ' + p.modelo + ') a ' + formatQ(p.precio) + '. ¿Está disponible?';
  var modalWaBtn = document.getElementById('modalWhatsApp');
  if (modalWaBtn) {
    modalWaBtn.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(waText);
    modalWaBtn.style.display = 'none'; // Force users to process payments through the cart
  }

  // Disable add if out of stock
  var addBtn = document.getElementById('modalAddToCart');
  if (p.existencia <= 0) {
    addBtn.disabled = true;
    addBtn.textContent = '❌ Agotado';
    addBtn.style.opacity = '0.4';
  } else {
    addBtn.disabled = false;
    addBtn.textContent = '🛒 Agregar al Carrito';
    addBtn.style.opacity = '1';
  }

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (window.lucide) window.lucide.createIcons();
}

function closeModal() {
  document.getElementById('productModal').classList.remove('open');
  document.body.style.overflow = '';
  currentProduct = null;
}

// ─── CART ─────────────────────────────────────────────────
function addToCart(productId, qty) {
  var p = allProducts.find(function(x) { return x.id === productId; });
  if (!p || p.existencia <= 0) return;

  var existing = cart.find(function(c) { return c.id === productId; });
  if (existing) {
    existing.qty = Math.min(existing.qty + qty, p.existencia);
  } else {
    cart.push({ id: productId, qty: Math.min(qty, p.existencia) });
  }

  saveCart();
  updateCartUI();
  bumpBadge();
}

function removeFromCart(productId) {
  cart = cart.filter(function(c) { return c.id !== productId; });
  saveCart();
  updateCartUI();
}

function updateCartQty(productId, delta) {
  var item = cart.find(function(c) { return c.id === productId; });
  if (!item) return;
  var p = allProducts.find(function(x) { return x.id === productId; });
  var newQty = item.qty + delta;
  if (newQty <= 0) {
    removeFromCart(productId);
    return;
  }
  if (p && newQty > p.existencia) newQty = p.existencia;
  item.qty = newQty;
  saveCart();
  updateCartUI();
}

function saveCart() {
  localStorage.setItem('pesados_cart', JSON.stringify(cart));
}

function getCartTotal() {
  var total = 0;
  for (var i = 0; i < cart.length; i++) {
    var p = allProducts.find(function(x) { return x.id === cart[i].id; });
    if (p) total += p.precio * cart[i].qty;
  }
  return total;
}

function getCartCount() {
  var count = 0;
  for (var i = 0; i < cart.length; i++) count += cart[i].qty;
  return count;
}

function updateCartUI() {
  var badge = document.getElementById('cartBadge');
  var count = getCartCount();
  badge.textContent = count;
  if (count > 0) {
    badge.classList.add('show');
  } else {
    badge.classList.remove('show');
  }

  // Cart items
  var container = document.getElementById('cartItems');
  var footer = document.getElementById('cartFooter');
  if (cart.length === 0) {
    container.innerHTML = '<div class="cart-empty"><div class="cart-empty-icon"><i data-lucide="shopping-cart"></i></div><p>Tu carrito está vacío</p><a href="#tienda" class="btn btn-outline" style="font-size:0.8rem;padding:0.6rem 1.5rem;" onclick="closeCart()">Explorar tienda</a></div>';
    footer.style.display = 'none';
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  footer.style.display = 'block';
  var html = '';
  for (var i = 0; i < cart.length; i++) {
    var item = cart[i];
    var p = allProducts.find(function(x) { return x.id === item.id; });
    if (!p) continue;
    var iconName = CAT_ICONS[p.categoria] || 'package';
    var fallbackIcon = '<div class="cart-item-placeholder"><i data-lucide="' + iconName + '"></i></div>';
    var imgHtml = '';
    var startSrc = p.imagen ? p.imagen : (p.modelo ? p.imgJpg : '');

    if (startSrc) {
      imgHtml = '<img src="' + startSrc + '" alt="" ' +
                'data-jpg="' + p.imgJpg + '" data-png="' + p.imgPng + '" data-icon="' + iconName + '" ' +
                'onerror="handleImgError(this)">';
    } else {
      imgHtml = fallbackIcon;
    }

    html += '<div class="cart-item">' +
      '<div class="cart-item-img">' + imgHtml + '</div>' +
      '<div class="cart-item-info">' +
        '<div class="cart-item-name">' + p.nombre + '</div>' +
        '<div class="cart-item-price">' + formatQ(p.precio) + ' × ' + item.qty + '</div>' +
        '<div class="cart-item-controls">' +
          '<button onclick="updateCartQty(\'' + item.id + '\',-1)">−</button>' +
          '<span class="cart-item-qty">' + item.qty + '</span>' +
          '<button onclick="updateCartQty(\'' + item.id + '\',1)">+</button>' +
          '<button class="cart-item-remove" onclick="removeFromCart(\'' + item.id + '\')">✕</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  container.innerHTML = html;

  // Totals
  var subtotal = getCartTotal();
  var shipping = SHIPPING_COST;
  document.getElementById('cartSubtotal').textContent = formatQ(subtotal);
  document.getElementById('cartShipping').textContent = formatQ(shipping);
  document.getElementById('cartTotal').textContent = formatQ(subtotal + shipping);

  if (window.lucide) window.lucide.createIcons();
}

function bumpBadge() {
  var badge = document.getElementById('cartBadge');
  badge.classList.remove('bump');
  void badge.offsetWidth; // trigger reflow
  badge.classList.add('bump');
}

function openCart() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ─── CHECKOUT ─────────────────────────────────────────────
function checkout() {
  if (cart.length === 0) return;
  var name = document.getElementById('checkoutName').value.trim();
  var phone = document.getElementById('checkoutPhone').value.trim();

  if (!name || !phone) {
    alert('Por favor completa nombre y teléfono');
    return;
  }

  var lines = ['🛒 *PEDIDO WEB - Pesados Chrome Shop*', ''];
  var subtotal = 0;

  lines.push('*PRODUCTOS:*');
  var productNum = 1;
  for (var i = 0; i < cart.length; i++) {
    var item = cart[i];
    var p = allProducts.find(function(x) { return x.id === item.id; });
    if (!p) continue;
    var lineTotal = p.precio * item.qty;
    subtotal += lineTotal;
    lines.push('');
    lines.push(productNum + '. ' + p.nombre + ' (' + p.modelo + ')');
    lines.push('Cantidad: ' + item.qty + ' × ' + formatQ(p.precio));
    lines.push('Subtotal: ' + formatQ(lineTotal));
    productNum++;
  }

  var shipping = SHIPPING_COST;
  var total = subtotal + shipping;

  lines.push('');
  lines.push('────────────────────────────');
  lines.push('*Resumen:*');
  lines.push('📦 Subtotal: ' + formatQ(subtotal));
  lines.push('🚚 Envío: ' + formatQ(shipping));
  lines.push('');
  lines.push('💰 *TOTAL: ' + formatQ(total) + '*');
  lines.push('');
  lines.push('💳 *Solicito opciones de pago para confirmar mi pedido.*');

  if (name || phone) {
    lines.push('');
    lines.push('*Datos del cliente:*');
    if (name) lines.push('Nombre: ' + name);
    if (phone) lines.push('Teléfono: ' + phone);
  }

  // Agregamos el número del cliente al mensaje si lo ingresó
  var waNumber = WA_NUMBER;

  // Limpiar carrito local
  cart = [];
  localStorage.removeItem('pesados_cart');

  // Abrir WhatsApp con el mensaje pre-llenado (se envía a Pesados Chrome Shop)
  var url = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(lines.join('\n'));
  window.open(url, '_blank');

  // Cerrar modal
  closeCart();
}

// ─── EXPOSE FUNCTIONS ─────────────────────────────────────
window.updateCartQty = updateCartQty;
window.removeFromCart = removeFromCart;
window.closeCart = closeCart;

// ─── EVENT LISTENERS ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {

  // Load products
  loadProducts();

  // ─── NAVBAR SCROLL ──────────────────────────────────────
  var navbar = document.getElementById('navbar');
  window.addEventListener('scroll', function() {
    if (window.scrollY > 60) navbar.classList.add('scrolled');
    else navbar.classList.remove('scrolled');
  }, { passive: true });

  // ─── HAMBURGER MENU ─────────────────────────────────────
  var hamburger = document.getElementById('hamburger');
  var navLinks = document.getElementById('navLinks');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function() {
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('active');
      document.body.style.overflow = navLinks.classList.contains('active') ? 'hidden' : '';
    });
    navLinks.querySelectorAll('a').forEach(function(link) {
      link.addEventListener('click', function() {
        hamburger.classList.remove('active');
        navLinks.classList.remove('active');
        document.body.style.overflow = '';
      });
    });
  }

  // ─── SCROLL ANIMATIONS ─────────────────────────────────
  var animElements = document.querySelectorAll('.fade-in, .fade-in-left, .fade-in-right');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          var parent = entry.target.parentElement;
          if (parent) {
            var siblings = parent.querySelectorAll('.fade-in, .fade-in-left, .fade-in-right');
            var index = Array.from(siblings).indexOf(entry.target);
            entry.target.style.transitionDelay = (index * 0.08) + 's';
          }
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    animElements.forEach(function(el) { observer.observe(el); });
  } else {
    animElements.forEach(function(el) { el.classList.add('visible'); });
  }

  // ─── COUNTER ANIMATION ─────────────────────────────────
  var counters = document.querySelectorAll('[data-count]');
  var countersAnimated = false;
  function animateCounters() {
    if (countersAnimated) return;
    countersAnimated = true;
    counters.forEach(function(counter) {
      var target = parseInt(counter.getAttribute('data-count'));
      var duration = 1800;
      var start = performance.now();
      function update(now) {
        var elapsed = now - start;
        var progress = Math.min(elapsed / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        counter.textContent = Math.round(eased * target) + (target >= 100 ? '+' : '');
        if (progress < 1) requestAnimationFrame(update);
      }
      requestAnimationFrame(update);
    });
  }
  if ('IntersectionObserver' in window) {
    var heroObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) { setTimeout(animateCounters, 600); heroObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.3 });
    var heroStats = document.querySelector('.hero-stats');
    if (heroStats) heroObserver.observe(heroStats);
  } else { setTimeout(animateCounters, 1000); }

  // ─── CHROME PARTICLES ──────────────────────────────────
  var particlesContainer = document.getElementById('particles');
  if (particlesContainer) {
    var particleCount = window.innerWidth < 768 ? 15 : 30;
    var colors = ['#C0C0C0', '#E8E8E8', '#FF6B1A', '#00D4FF', '#FFFFFF'];
    for (var i = 0; i < particleCount; i++) {
      var particle = document.createElement('div');
      particle.className = 'particle';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.animationDelay = Math.random() * 8 + 's';
      particle.style.animationDuration = (6 + Math.random() * 6) + 's';
      var size = 1 + Math.random() * 3;
      particle.style.width = size + 'px';
      particle.style.height = size + 'px';
      particle.style.background = colors[Math.floor(Math.random() * colors.length)];
      particlesContainer.appendChild(particle);
    }
  }

  // ─── PARALLAX ──────────────────────────────────────────
  var heroBg = document.querySelector('.hero-bg img');
  if (heroBg && window.innerWidth > 768) {
    window.addEventListener('scroll', function() {
      if (window.scrollY < window.innerHeight) {
        heroBg.style.transform = 'scale(1.1) translateY(' + (window.scrollY * 0.15) + 'px)';
      }
    }, { passive: true });
  }

  // ─── SMOOTH SCROLL ─────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      var targetId = this.getAttribute('href');
      if (targetId === '#') return;
      var target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        var offset = navbar ? navbar.offsetHeight + 10 : 80;
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
      }
    });
  });

  // ─── FILTER EVENTS ─────────────────────────────────────
  var searchInput = document.getElementById('searchInput');
  var searchClearBtn = document.getElementById('searchClearBtn');
  var debounceTimer;

  searchInput.addEventListener('input', function() {
    // Show/hide clear button
    if (this.value) {
      searchClearBtn.classList.add('visible');
    } else {
      searchClearBtn.classList.remove('visible');
    }
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function() {
      applyFilters();
      updateClearAllBtn();
    }, 300);
  });

  searchClearBtn.addEventListener('click', function() {
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');
    applyFilters();
    updateClearAllBtn();
    searchInput.focus();
  });

  // Advanced filters toggle
  var advToggle = document.getElementById('advFiltersToggle');
  var advPanel = document.getElementById('advFiltersPanel');
  advToggle.addEventListener('click', function() {
    this.classList.toggle('open');
    advPanel.classList.toggle('open');
  });

  // Brand filter
  document.getElementById('filterBrand').addEventListener('change', function() {
    applyFilters();
    updateClearAllBtn();
  });

  // Category select (hidden, synced from pills)
  document.getElementById('filterCategory').addEventListener('change', function() {
    applyFilters();
    updateClearAllBtn();
  });

  // Stock toggle (new style)
  document.getElementById('filterStock').addEventListener('click', function() {
    this.classList.toggle('active');
    var icon = this.querySelector('.adv-stock-icon');
    var text = this.querySelector('.adv-stock-text');
    if (this.classList.contains('active')) {
      icon.textContent = '🟢';
      text.textContent = 'Solo con existencia';
    } else {
      icon.textContent = '⚪';
      text.textContent = 'Mostrar todos los productos';
    }
    applyFilters();
    updateClearAllBtn();
  });

  // Clear all filters
  document.getElementById('clearAllFilters').addEventListener('click', function() {
    searchInput.value = '';
    searchClearBtn.classList.remove('visible');
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterBrand').value = '';
    var stockBtn = document.getElementById('filterStock');
    stockBtn.classList.remove('active');
    var icon = stockBtn.querySelector('.adv-stock-icon');
    var text = stockBtn.querySelector('.adv-stock-text');
    if (icon) { icon.textContent = '⚪'; }
    if (text) { text.textContent = 'Mostrar todos los productos'; }
    // Reset pills to "Todos"
    var allPill = document.querySelector('.filter-pill:first-child');
    if (allPill) allPill.click();
    else applyFilters();
    this.style.display = 'none';
  });

  document.getElementById('loadMoreBtn').addEventListener('click', renderMore);

  function updateClearAllBtn() {
    var hasSearch = searchInput.value.trim() !== '';
    var hasCat = document.getElementById('filterCategory').value !== '';
    var hasBrand = document.getElementById('filterBrand').value !== '';
    var hasStock = document.getElementById('filterStock').classList.contains('active');
    var clearBtn = document.getElementById('clearAllFilters');
    clearBtn.style.display = (hasSearch || hasCat || hasBrand || hasStock) ? 'inline-flex' : 'none';
  }

  // ─── CATEGORY CARDS → FILTER ───────────────────────────
  document.querySelectorAll('.category-card').forEach(function(card) {
    card.addEventListener('click', function(e) {
      e.preventDefault();
      var catName = this.querySelector('.category-name').textContent.toLowerCase();
      // Map category card name to filter value
      var map = {
        'silvines / faros': 'silvines', 'loderas': 'loderas', 'bocinas': 'bocinas',
        'espejos': 'espejos', 'escapes': 'escapes', 'iluminación led': 'iluminacion',
        'aros / rines': 'aros', 'persianas': 'persianas', 'antenas': 'antenas', 'timones': 'timones'
      };
      var filterVal = map[catName] || '';
      if (filterVal) {
        document.getElementById('filterCategory').value = filterVal;
        applyFilters();
        updateClearAllBtn();
        var tienda = document.getElementById('tienda');
        window.scrollTo({ top: tienda.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
      }
    });
  });


  // ─── PRODUCT GRID CLICKS ───────────────────────────────
  document.getElementById('productsGrid').addEventListener('click', function(e) {
    // Add to cart button
    var addBtn = e.target.closest('.product-card-add');
    if (addBtn) {
      e.stopPropagation();
      var id = addBtn.dataset.id; // Not parseInt, ID can be string
      addToCart(id, 1);
      openCart();
      return;
    }
    // Product card click → modal
    var card = e.target.closest('.product-card');
    if (card) {
      var idx = card.dataset.idx; // Not parseInt, ID can be string
      openModal(idx);
    }
  });

  // ─── MODAL EVENTS ──────────────────────────────────────
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('productModal').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
  });
  document.getElementById('modalQtyMinus').addEventListener('click', function() {
    if (modalQty > 1) {
      modalQty--;
      document.getElementById('modalQtyValue').textContent = modalQty;
    }
  });
  document.getElementById('modalQtyPlus').addEventListener('click', function() {
    if (currentProduct && modalQty < currentProduct.existencia) {
      modalQty++;
      document.getElementById('modalQtyValue').textContent = modalQty;
    }
  });
  document.getElementById('modalAddToCart').addEventListener('click', function() {
    if (currentProduct) {
      addToCart(currentProduct.id, modalQty);
      closeModal();
      openCart();
    }
  });

  // ─── CART EVENTS ───────────────────────────────────────
  document.getElementById('cartToggle').addEventListener('click', function() {
    if (document.getElementById('cartSidebar').classList.contains('open')) {
      closeCart();
    } else {
      openCart();
    }
  });
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('checkoutBtn').addEventListener('click', checkout);

  // ─── KEYBOARD ──────────────────────────────────────────
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeModal();
      closeCart();
    }
  });

  // ─── ACTIVE NAV ────────────────────────────────────────
  var sections = document.querySelectorAll('section[id]');
  var navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
  window.addEventListener('scroll', function() {
    var current = '';
    sections.forEach(function(section) {
      if (window.scrollY >= section.offsetTop - 120) current = section.getAttribute('id');
    });
    navAnchors.forEach(function(a) {
      a.style.color = '';
      if (a.getAttribute('href') === '#' + current) a.style.color = 'var(--naranja)';
    });
  }, { passive: true });

  console.log('🚛 Pesados Chrome Shop v2.0 — E-Commerce — De la cabeza hasta las ruedas 🔥');
});

})();
