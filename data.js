/**
 * Sztuka Dekoracji — Dane katalogu, konfiguratora 3D i opinii
 */

window.SD_DATA = {
  shapes: [
    {
      id: 'amfora',
      name: 'Amfora Klasyczna',
      subtitle: 'Płynna, smukła sylwetka inspirowana antykiem',
      basePrice: 240,
      heightCm: 34,
      widthCm: 19,
      weightKg: 1.6,
      defaultAddon: 'pampas',
      rimY: 1.32,
      cavityRadius: 0.24,
      icon: 'vase-amphora'
    },
    {
      id: 'kolumna',
      name: 'Kolumna Ryflowana',
      subtitle: 'Architektoniczna forma z subtelnymi żłobieniami',
      basePrice: 280,
      heightCm: 36,
      widthCm: 16,
      weightKg: 2.1,
      defaultAddon: 'eukaliptus',
      rimY: 1.42,
      cavityRadius: 0.34,
      icon: 'vase-fluted'
    },
    {
      id: 'kula',
      name: 'Kula Organiczna',
      subtitle: 'Rzeźbiarskie, miękkie proporcje do wnętrz wabi-sabi',
      basePrice: 220,
      heightCm: 25,
      widthCm: 26,
      weightKg: 1.9,
      defaultAddon: 'eukaliptus',
      rimY: 0.94,
      cavityRadius: 0.22,
      icon: 'vase-sphere'
    },
    {
      id: 'misa',
      name: 'Misa na Postumencie',
      subtitle: 'Reprezentacyjna misa stołowa i dekoracja centralna',
      basePrice: 260,
      heightCm: 17,
      widthCm: 32,
      weightKg: 2.3,
      defaultAddon: 'kamienie',
      rimY: 0.56,
      cavityRadius: 0.72,
      icon: 'bowl'
    },
    {
      id: 'swieczniki',
      name: 'Trio Świeczników',
      subtitle: 'Zestaw trzech rzeźbionych świeczników o różnej wysokości',
      basePrice: 290,
      heightCm: 28,
      widthCm: 28,
      weightKg: 1.8,
      defaultAddon: 'swiece',
      rimY: 1.05,
      cavityRadius: 0.14,
      icon: 'candlesticks'
    },
    {
      id: 'luk',
      name: 'Łuk Architektoniczny',
      subtitle: 'Minimalistyczna rzeźba galeryjna o geometrycznej linii',
      basePrice: 310,
      heightCm: 31,
      widthCm: 24,
      weightKg: 2.4,
      defaultAddon: 'swiece',
      rimY: 0.16,
      cavityRadius: 0.20,
      icon: 'arch'
    }
  ],

  materials: [
    {
      id: 'ceramika',
      name: 'Ceramika matowa',
      note: 'Aksamitna, lekko porowata faktura kamionki',
      priceDelta: 0,
      roughness: 0.86,
      metalness: 0.03,
      bump: 'speckle',
      defaultColor: '#E9E1D4'
    },
    {
      id: 'trawertyn',
      name: 'Trawertyn naturalny',
      note: 'Szlachetny odlew mineralny o porowatych żyłkach',
      priceDelta: 90,
      roughness: 0.90,
      metalness: 0.02,
      bump: 'travertine',
      defaultColor: '#D8CBB8'
    },
    {
      id: 'porcelana',
      name: 'Porcelana szkliwiona',
      note: 'Delikatny satynowy połysk z subtelnym refleksem',
      priceDelta: 110,
      roughness: 0.24,
      metalness: 0.08,
      bump: 'smooth',
      defaultColor: '#8D9582'
    },
    {
      id: 'terakota',
      name: 'Glina terakotowa',
      note: 'Ciepłe, ręcznie wypalane rzemiosło z nutą ziemi',
      priceDelta: 45,
      roughness: 0.92,
      metalness: 0.02,
      bump: 'clay',
      defaultColor: '#B87B5E'
    },
    {
      id: 'kamien',
      name: 'Kamień architektoniczny',
      note: 'Głęboka, mineralna masa o chłodnym charakterze',
      priceDelta: 80,
      roughness: 0.78,
      metalness: 0.06,
      bump: 'stone',
      defaultColor: '#4A4844'
    },
    {
      id: 'mosiadz',
      name: 'Mosiądz szczotkowany',
      note: 'Ciepły metaliczny połysk o delikatnym szlifie',
      priceDelta: 190,
      roughness: 0.30,
      metalness: 0.88,
      bump: 'brushed',
      defaultColor: '#B9965B'
    }
  ],

  colors: [
    { id: 'alabaster', name: 'Alabaster', hex: '#EDE6DA' },
    { id: 'piasek', name: 'Ciepły piasek', hex: '#D8C6AE' },
    { id: 'szalwia', name: 'Szałwia', hex: '#8A927E' },
    { id: 'terakota', name: 'Terakota', hex: '#B47154' },
    { id: 'taupe', name: 'Taupe', hex: '#9A8C7E' },
    { id: 'bronz', name: 'Stare złoto', hex: '#B08D57' },
    { id: 'oliwka', name: 'Ciemna oliwka', hex: '#4F5647' },
    { id: 'antracyt', name: 'Antracyt', hex: '#383430' }
  ],

  addons: [
    {
      id: 'brak',
      name: 'Bez dodatków',
      desc: 'Czysta forma rzeźbiarska',
      priceDelta: 0
    },
    {
      id: 'pampas',
      name: 'Trawa pampasowa',
      desc: 'Bukiet suszonych kłosów i gałązek',
      priceDelta: 75
    },
    {
      id: 'eukaliptus',
      name: 'Eukaliptus i oliwka',
      desc: 'Stabilizowane, subtelne gałązki',
      priceDelta: 85
    },
    {
      id: 'swiece',
      name: 'Świece stożkowe',
      desc: 'Ręcznie maczany wosk sojowo-pszczeli',
      priceDelta: 55
    },
    {
      id: 'kamienie',
      name: 'Kule dekoracyjne',
      desc: 'Zestaw kamieni i kul travertynowych',
      priceDelta: 65
    },
    {
      id: 'lampion',
      name: 'Szklany klosz',
      desc: 'Dmuchane szkło o subtelnym dymieniu',
      priceDelta: 110
    }
  ],

  pedestals: [
    {
      id: 'brak',
      name: 'Bez podstawy',
      priceDelta: 0
    },
    {
      id: 'orzech',
      name: 'Taca orzechowa',
      priceDelta: 95
    },
    {
      id: 'marmur',
      name: 'Plinta z trawertynu',
      priceDelta: 135
    },
    {
      id: 'pierscien',
      name: 'Mosiężny pierścień',
      priceDelta: 80
    }
  ],

  sizes: [
    { id: 'S', label: 'S', name: 'Kameralny', scale: 0.84, multiplier: 0.88, leadDays: '4–6 dni' },
    { id: 'M', label: 'M', name: 'Standardowy', scale: 1.0, multiplier: 1.0, leadDays: '5–8 dni' },
    { id: 'L', label: 'L', name: 'Monumentalny', scale: 1.22, multiplier: 1.32, leadDays: '7–10 dni' }
  ],

  lightingMoods: [
    { id: 'studio', name: 'Studio dzienne' },
    { id: 'galeria', name: 'Ciepła galeria' },
    { id: 'wieczor', name: 'Wieczorne świece' }
  ],

  surfaces: [
    { id: 'alabaster', name: 'Plinta gipsowa' },
    { id: 'dab', name: 'Blat dębowy' },
    { id: 'len', name: 'Obrus lniany' }
  ],

  products: [
    {
      id: 'prod-amfora-sol',
      name: 'Amfora Solis z pampasem',
      category: 'wazony',
      categoryLabel: 'Wazony',
      price: 410,
      badge: 'Bestseller',
      dimensions: '34 × 19 cm',
      materialLabel: 'Ceramika matowa',
      description: 'Klasyczna amfora o aksamitnym, piaskowym wykończeniu z kompozycją suszonej trawy pampasowej na orzechowej tacy.',
      preset: {
        shape: 'amfora',
        material: 'ceramika',
        color: '#EDE6DA',
        addon: 'pampas',
        pedestal: 'orzech',
        size: 'M',
        engraving: '',
        lighting: 'studio',
        surface: 'alabaster'
      }
    },
    {
      id: 'prod-kolumna-doric',
      name: 'Kolumna Ryflowana Nero',
      category: 'wazony',
      categoryLabel: 'Wazony',
      price: 445,
      badge: 'Nowość',
      dimensions: '36 × 16 cm',
      materialLabel: 'Kamień architektoniczny',
      description: 'Rzeźbiarski wazon inspirowany architekturą klasyczną, z subtelnymi pionowymi żłobieniami i gałązkami eukaliptusa.',
      preset: {
        shape: 'kolumna',
        material: 'kamien',
        color: '#383430',
        addon: 'eukaliptus',
        pedestal: 'brak',
        size: 'M',
        engraving: '',
        lighting: 'galeria',
        surface: 'dab'
      }
    },
    {
      id: 'prod-trio-aura',
      name: 'Trio Świeczników Aura',
      category: 'swieczniki',
      categoryLabel: 'Świeczniki',
      price: 615,
      badge: 'Edycja pracowni',
      dimensions: '28 × 28 cm',
      materialLabel: 'Mosiądz szczotkowany',
      description: 'Komplet trzech smukłych świeczników z mosiądzu szczotkowanego, zestawionych z naturalnymi świecami stożkowymi.',
      preset: {
        shape: 'swieczniki',
        material: 'mosiadz',
        color: '#B08D57',
        addon: 'swiece',
        pedestal: 'pierscien',
        size: 'M',
        engraving: 'Aura 2026',
        lighting: 'wieczor',
        surface: 'len'
      }
    },
    {
      id: 'prod-misa-terra',
      name: 'Misa Trawertynowa Kora',
      category: 'kompozycje',
      categoryLabel: 'Kompozycje stołowe',
      price: 550,
      badge: 'Ręcznie odlewana',
      dimensions: '17 × 32 cm',
      materialLabel: 'Trawertyn naturalny',
      description: 'Szeroka misa na stabilnym postumencie z kulami kamiennymi — idealne centrum stołu jadalnego lub wyspy.',
      preset: {
        shape: 'misa',
        material: 'trawertyn',
        color: '#D8C6AE',
        addon: 'kamienie',
        pedestal: 'marmur',
        size: 'M',
        engraving: '',
        lighting: 'studio',
        surface: 'dab'
      }
    },
    {
      id: 'prod-kula-szalwia',
      name: 'Wazon Kula Szałwiowa',
      category: 'wazony',
      categoryLabel: 'Wazony',
      price: 415,
      badge: 'Limitowana',
      dimensions: '25 × 26 cm',
      materialLabel: 'Porcelana szkliwiona',
      description: 'Organiczna forma oblana satynowym szkliwem w odcieniu zgaszonej szałwii, uzupełniona stabilizowaną oliwką.',
      preset: {
        shape: 'kula',
        material: 'porcelana',
        color: '#8A927E',
        addon: 'eukaliptus',
        pedestal: 'brak',
        size: 'M',
        engraving: '',
        lighting: 'studio',
        surface: 'alabaster'
      }
    },
    {
      id: 'prod-luk-atelier',
      name: 'Łuk Galeryjny Atelier',
      category: 'zestawy',
      categoryLabel: 'Zestawy okolicznościowe',
      price: 585,
      badge: 'Na śluby i eventy',
      dimensions: '31 × 24 cm',
      materialLabel: 'Trawertyn naturalny',
      description: 'Minimalistyczny łuk z osadzonymi świecami i kamienną plintą — ulubiona dekoracja stołu pary młodej.',
      preset: {
        shape: 'luk',
        material: 'trawertyn',
        color: '#EDE6DA',
        addon: 'swiece',
        pedestal: 'marmur',
        size: 'M',
        engraving: 'Anna & Michał',
        lighting: 'wieczor',
        surface: 'len'
      }
    },
    {
      id: 'prod-terakota-wabi',
      name: 'Amfora Glina Sienna',
      category: 'kompozycje',
      categoryLabel: 'Kompozycje stołowe',
      price: 455,
      badge: 'Kolekcja ziemia',
      dimensions: '41 × 23 cm',
      materialLabel: 'Glina terakotowa',
      description: 'Monumentalna amfora z wypalanej gliny w ciepłym odcieniu terakoty, podkreślona szklanym kloszem.',
      preset: {
        shape: 'amfora',
        material: 'terakota',
        color: '#B47154',
        addon: 'lampion',
        pedestal: 'orzech',
        size: 'L',
        engraving: '',
        lighting: 'galeria',
        surface: 'dab'
      }
    },
    {
      id: 'prod-zestaw-salon',
      name: 'Zestaw Światło i Forma',
      category: 'zestawy',
      categoryLabel: 'Zestawy okolicznościowe',
      price: 530,
      badge: 'Prezentowy',
      dimensions: '36 × 16 cm',
      materialLabel: 'Porcelana szkliwiona',
      description: 'Kolumna w kolorze taupe połączona z ciepłym szklanym kloszem i tacą z orzecha — gotowa na wyjątkowy prezent.',
      preset: {
        shape: 'kolumna',
        material: 'porcelana',
        color: '#9A8C7E',
        addon: 'lampion',
        pedestal: 'orzech',
        size: 'M',
        engraving: 'Dla Domu',
        lighting: 'galeria',
        surface: 'alabaster'
      }
    }
  ],

  testimonials: [
    {
      quote: 'Kreator 3D pozwolił nam zobaczyć dokładnie, jak trawertynowa misa i mosiężne świeczniki będą wyglądać w wieczornym świetle. Na żywo efekt przeszedł oczekiwania.',
      author: 'Karolina Nowak',
      role: 'Architektka wnętrz, Warszawa'
    },
    {
      quote: 'Zamówiliśmy 14 spersonalizowanych łuków z grawerem naszych inicjałów na wesele. Goście pytali o nie cały wieczór, a dziś zdobią nasz salon.',
      author: 'Magdalena i Piotr Zielińscy',
      role: 'Zamówienie weselne, Kraków'
    },
    {
      quote: 'Niezwykła jakość ceramiki i piękne, bezpieczne pakowanie. Możliwość dopasowania koloru i podstawy jeszcze przed zamówieniem to absolutny hit.',
      author: 'Tomasz Kowalczyk',
      role: 'Właściciel restauracji, Gdańsk'
    }
  ],

  calculateConfig(config) {
    const shape = this.shapes.find(s => s.id === config.shape) || this.shapes[0];
    const material = this.materials.find(m => m.id === config.material) || this.materials[0];
    const color = this.colors.find(c => c.hex.toLowerCase() === (config.color || '').toLowerCase());
    const addon = this.addons.find(a => a.id === config.addon) || this.addons[0];
    const pedestal = this.pedestals.find(p => p.id === config.pedestal) || this.pedestals[0];
    const size = this.sizes.find(s => s.id === config.size) || this.sizes[1];

    const engravingClean = (config.engraving || '').trim();
    const engravingPrice = engravingClean.length > 0 ? 45 : 0;

    const subtotal = (shape.basePrice + material.priceDelta) * size.multiplier;
    const total = Math.round((subtotal + addon.priceDelta + pedestal.priceDelta + engravingPrice) / 5) * 5;

    const heightCm = Math.round(shape.heightCm * size.scale);
    const widthCm = Math.round(shape.widthCm * size.scale);
    const weightKg = (shape.weightKg * size.scale).toFixed(1).replace('.', ',');

    return {
      shape,
      material,
      colorName: color ? color.name : config.color,
      addon,
      pedestal,
      size,
      engraving: engravingClean,
      engravingPrice,
      total,
      heightCm,
      widthCm,
      weightKg,
      leadDays: size.leadDays
    };
  },

  formatPrice(value) {
    return new Intl.NumberFormat('pl-PL', {
      style: 'currency',
      currency: 'PLN',
      maximumFractionDigits: 0
    }).format(value);
  }
};
