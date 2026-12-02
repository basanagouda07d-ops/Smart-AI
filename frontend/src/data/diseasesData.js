export const diseasesData = [
  {
    id: 'early_blight',
    name: 'Early Blight',
    scientificName: 'Alternaria solani / porri complex',
    category: 'Fungal Infection',
    defaultConfidence: 87.3,
    severity: 'High',
    severityColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    accentColor: '#f59e0b',
    icon: 'AlertTriangle',
    summary: 'A pervasive fungal pathogen causing concentric necrotic rings, leaf tipping, and severe photosynthetic loss in onion crops.',
    symptoms: [
      'Small, water-soaked lesions that rapidly enlarge into dark brown-to-black spots with concentric rings ("bullseye" pattern).',
      'Chlorosis and yellowing beginning at leaf tips and extending downwards along the foliage.',
      'Premature defoliation, stunted bulb maturation, and reduced harvest weight by 35% - 50%.',
      'Velvety dark spore mass visibly flourishing along the center of mature lesions under high humidity.'
    ],
    spreadConditions: {
      temperature: '22°C - 30°C (72°F - 86°F)',
      humidity: '> 80% relative humidity, prolonged leaf wetness',
      vectors: 'Wind-blown spores, rain splashes, and infected crop residues from preceding solanaceous/allium seasons.'
    },
    organicTreatments: [
      {
        title: 'Neem Seed Kernel Extract (NSKE 5%)',
        dosage: '50 ml / liter of water',
        notes: 'Spray at 10-day intervals early in the morning to suppress spore germination and fungal mycelium proliferation.'
      },
      {
        title: 'Trichoderma viride / harzianum Bio-fungicide',
        dosage: '5 g / liter or 2.5 kg / acre soil application with FYM',
        notes: 'Antagonistic beneficial fungus that colonizes roots and foliage, actively parasitizing pathogenic fungi.'
      },
      {
        title: 'Copper Octanoate (Copper Soap)',
        dosage: '4 - 6 ml / liter of water',
        notes: 'OMRI-listed organic fungicide effective against early-stage leaf blights without excessive copper toxicity.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Mancozeb 75% WP',
        dosage: '2.5 g / liter of water (600 - 800 g / acre)',
        stage: 'Preventative & early infection stage',
        interval: 'Repeat every 7 - 10 days during humid overcast periods.'
      },
      {
        name: 'Azoxystrobin 18.2% + Difenoconazole 11.4% SC',
        dosage: '1 ml / liter of water (200 ml / acre)',
        stage: 'Curative systemic protection',
        interval: 'Maximum 2 sprays per growing cycle with alternating chemical modes of action.'
      },
      {
        name: 'Chlorothalonil 75% WP',
        dosage: '2 g / liter of water',
        stage: 'Foliar protective spray',
        interval: 'Apply immediately upon noticing first characteristic concentric leaf spots.'
      }
    ],
    prevention: [
      'Practice a minimum 3-year crop rotation with non-allium and non-solanaceous crops (e.g., maize, pulses).',
      'Switch strictly to drip or furrow irrigation to minimize canopy foliage wetting and leaf moisture dwell times.',
      'Ensure optimal plant spacing (15 cm x 10 cm) to maximize air circulation through the crop canopy.',
      'Deep plow and burn or compost crop debris immediately following harvest to break the fungal overwintering cycle.'
    ]
  },
  {
    id: 'purple_blotch',
    name: 'Purple Blotch',
    scientificName: 'Alternaria porri',
    category: 'Severe Fungal Disease',
    defaultConfidence: 96.8,
    severity: 'Severe',
    severityColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    accentColor: '#a855f7',
    icon: 'AlertOctagon',
    summary: 'The most devastating foliar fungal disease affecting onion worldwide, identifiable by deep purple sunken lesions with yellow halos.',
    symptoms: [
      'Water-soaked spots on leaves and seed stalks that rapidly turn brown to distinctive purplish-violet with sunken centers.',
      'Lesions frequently surrounded by a broad chlorotic yellow margin extending up and down the leaf blade.',
      'Girdling of older leaves causing them to buckle, collapse, and prematurely dry out.',
      'Dark brown to black velvety concentric rings consisting of masses of conidiophores under humid mornings.'
    ],
    spreadConditions: {
      temperature: '21°C - 30°C (optimum 25°C)',
      humidity: '90% or higher relative humidity for 12+ consecutive hours',
      vectors: 'Thrips feeding punctures provide initial entry sites; airborne fungal conidia transported on wind gusts.'
    },
    organicTreatments: [
      {
        title: 'Pseudomonas fluorescens 1% WP',
        dosage: '10 g / liter of water or 2.5 kg / hectare',
        notes: 'Produces siderophores and antibiotic compounds that protect leaf surface microflora from Alternaria invasion.'
      },
      {
        title: 'Panchagavya Foliar Spray',
        dosage: '3% solution (30 ml / liter of water)',
        notes: 'Traditional bio-enhancer boosting plant systemic acquired resistance (SAR) against foliar pathogens.'
      },
      {
        title: 'Potassium Bicarbonate + Horticultural Oil',
        dosage: '3 g potassium bicarbonate + 5 ml oil / liter',
        notes: 'Disrupts fungal cell wall osmotic balance upon direct contact.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Tebuconazole 25.9% EC (Folicur)',
        dosage: '1.5 ml / liter of water (300 ml / acre)',
        stage: 'High-efficacy systemic triazole',
        interval: 'Apply at first appearance; highly effective eradicant.'
      },
      {
        name: 'Propiconazole 25% EC (Tilt)',
        dosage: '1 ml / liter of water',
        stage: 'Curative foliar application',
        interval: 'Repeat after 12 - 14 days if wet weather persists.'
      },
      {
        name: 'Mancozeb 64% + Metalaxyl 8% WP',
        dosage: '2.5 g / liter of water',
        stage: 'Combination protective-systemic',
        interval: 'Provides broad-spectrum suppression against both Purple Blotch and Downy Mildew co-infections.'
      }
    ],
    prevention: [
      'Maintain aggressive control of Onion Thrips (Thrips tabaci) as their feeding wounds are primary fungal entry points.',
      'Treat seed sets with Thiram or Captan (2.5 g / kg seed) before planting.',
      'Adopt raised bed planting to prevent waterlogging and reduce soil-level relative humidity.',
      'Avoid high nitrogen fertilizer applications which stimulate lush, soft vegetative foliage prone to infection.'
    ]
  },
  {
    id: 'stemphylium_blight',
    name: 'Stemphylium Leaf Blight',
    scientificName: 'Stemphylium vesicarium',
    category: 'Fungal Foliar Disease',
    defaultConfidence: 98.1,
    severity: 'High',
    severityColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    accentColor: '#eab308',
    icon: 'AlertTriangle',
    summary: 'A fast-spreading fungal blight causing elongated tan to olive-brown lesions that coalesce and cause complete dieback of the onion foliage.',
    symptoms: [
      'Small, light yellow to brown water-soaked spots that elongate into spindle-shaped tan or olive-colored lesions.',
      'Lesions merge together along the leaf veins, leading to complete tip burn, blighting, and leaf collapse.',
      'Dark olive-black powdery fungal fruiting bodies covering the centers of infected leaves in warm, damp weather.',
      'Premature leaf death that prevents bulb filling, causing 40% - 70% bulb yield shrinkage.'
    ],
    spreadConditions: {
      temperature: '18°C - 26°C with intermittent warm spells',
      humidity: 'Prolonged dew or surface wetness exceeding 16 continuous hours',
      vectors: 'Overwintering pseudothecia in debris; airborne ascospores and conidia during windy dry intervals after rain.'
    },
    organicTreatments: [
      {
        title: 'Bacillus subtilis Bio-fungicide',
        dosage: '5 ml / liter of water',
        notes: 'Forms a protective bacterial biofilm preventing spore germination and germ tube penetration.'
      },
      {
        title: 'Equisetum (Horsetail) Decoction / Silica Spray',
        dosage: '10% aqueous extract or 2 ml liquid potassium silicate / liter',
        notes: 'Hardens plant cell epidermal walls, reducing fungal hyphae mechanical penetration.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Pyraclostrobin 20% WG',
        dosage: '1 g / liter of water (200 g / acre)',
        stage: 'QoI strobilurin fungicide',
        interval: 'Inhibits fungal mitochondrial respiration; apply as protective cover.'
      },
      {
        name: 'Difenoconazole 25% EC',
        dosage: '1 ml / liter of water',
        stage: 'Demethylation inhibitor (DMI)',
        interval: 'Strong curative action when sprayed within 48 hours of infection onset.'
      }
    ],
    prevention: [
      'Destroy all cull piles and volunteers around onion fields prior to planting.',
      'Apply silicon and balanced potassium (K) nutrition to strengthen leaf cuticles.',
      'Avoid overhead sprinkler watering, especially late in the afternoon.'
    ]
  },
  {
    id: 'downy_mildew',
    name: 'Downy Mildew',
    scientificName: 'Peronospora destructor',
    category: 'Oomycete Infection',
    defaultConfidence: 95.9,
    severity: 'Severe',
    severityColor: 'text-red-400 bg-red-500/10 border-red-500/30',
    accentColor: '#ef4444',
    icon: 'Flame',
    summary: 'A cool, humid weather pathogen causing pale-green oval lesions covered in violet-gray velvety mildew, leading to rapid field-wide destruction.',
    symptoms: [
      'Pale green, oval to cylindrical patches that appear on the oldest leaves first.',
      'Distinctive purplish-gray or violet felt-like downy growth flourishing on affected leaf surfaces in humid morning air.',
      'Infected leaves become soft, pale, curl downwards, and collapse.',
      'Secondary invasion by Alternaria and Botrytis on dying mildew-damaged tissues.'
    ],
    spreadConditions: {
      temperature: '10°C - 20°C (cool humid nights followed by warm overcast days)',
      humidity: 'Relative humidity > 95% for 4 - 6 hours overnight',
      vectors: 'Oospores in soil and systemic mycelium inside infected planting sets or bulbs.'
    },
    organicTreatments: [
      {
        title: 'Bordeaux Mixture (1%)',
        dosage: '1 kg Copper Sulfate + 1 kg Quicklime in 100 liters of water',
        notes: 'Classic protective mineral spray creating an inhospitable barrier against oomycete spore germination.'
      },
      {
        title: 'Potassium Phosphite Bio-stimulant',
        dosage: '2.5 ml / liter of water',
        notes: 'Triggers natural phytoalexin production inside onion cells to fight off oomycete invasion.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Metalaxyl 8% + Mancozeb 64% WP (Ridomil MZ)',
        dosage: '2.5 g / liter of water',
        stage: 'Systemic + contact combination',
        interval: 'Apply preventatively when cool damp weather is forecast.'
      },
      {
        name: 'Dimethomorph 50% WP',
        dosage: '1 g / liter of water',
        stage: 'Oomycete cell wall synthesis inhibitor',
        interval: 'Rotate with Mancozeb to prevent fungicide resistance buildup.'
      }
    ],
    prevention: [
      'Select well-drained, sunny fields with good air drainage away from water bodies.',
      'Plant certified disease-free onion sets; do not save bulbs from mildew-infected blocks.',
      'Ensure rows are oriented in the direction of prevailing winds to speed leaf drying.'
    ]
  },
  {
    id: 'healthy',
    name: 'Healthy Onion Crop',
    scientificName: 'Allium cepa',
    category: 'Optimal Plant Health',
    defaultConfidence: 99.4,
    severity: 'Healthy',
    severityColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    accentColor: '#10b981',
    icon: 'CheckCircle2',
    summary: 'The onion foliage exhibits robust vigor, deep blue-green coloration, turgid upright leaves, and complete absence of pathogenic lesions or blights.',
    symptoms: [
      'Uniform deep green/glaucous waxy leaf coating (bloom) without necrotic lesions.',
      'Strong upright erect stems and vigorous central fan formation.',
      'Well-formed, clean neck tissues without soft rot or sunken water spots.',
      'High photosynthetic efficiency and optimal bulb swelling metrics.'
    ],
    spreadConditions: {
      temperature: '15°C - 28°C ideal growing range',
      humidity: '40% - 65% balanced ambient humidity',
      vectors: 'Maintained with balanced N-P-K nutrition, IPM monitoring, and drip irrigation.'
    },
    organicTreatments: [
      {
        title: 'Routine Seaweed Extract & Humic Acid Foliar Feed',
        dosage: '2 ml / liter every 14 days',
        notes: 'Maintains osmotic cell turgor, root vigor, and micronutrient balance.'
      },
      {
        title: 'Preventative Bio-fungicide Inoculation',
        dosage: 'Trichoderma harzianum soil drench monthly',
        notes: 'Maintains healthy root rhizosphere and suppresses latent soil pathogens.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'No Fungicide Required',
        dosage: 'N/A',
        stage: 'Monitoring phase',
        interval: 'Conduct weekly scout inspections for early thrips activity or humidity spikes.'
      }
    ],
    prevention: [
      'Continue regular soil moisture monitoring and avoid water stress during bulb enlargement.',
      'Keep field borders weed-free to eliminate alternative hosts for onion thrips and viruses.',
      'Apply balanced potassium and sulfur fertilizer to maximize skin firmness and storage shelf life.'
    ]
  },
  {
    id: 'iris_yellow_virus',
    name: 'Iris Yellow Spot Virus (IYSV)',
    scientificName: 'Tospovirus (IYSV)',
    category: 'Viral Pathogen',
    defaultConfidence: 87.8,
    severity: 'Severe',
    severityColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    accentColor: '#f59e0b',
    icon: 'AlertTriangle',
    summary: 'A high-impact viral disease transmitted by onion thrips, producing bleached straw-colored diamond lesions with green centers, causing lodging and yield collapse.',
    symptoms: [
      'Characteristic diamond-shaped or spindle chlorotic lesions that bleach into dry straw-white patches.',
      'Characteristic "green islands" of surviving tissue trapped inside bleached necrotic areas on leaves and seed scapes.',
      'Extensive lodging of seed stalks and premature foliage dieback during hot, dry growing conditions.',
      'Reduced bulb size, scale cracking, and severe storage rot vulnerability.'
    ],
    spreadConditions: {
      temperature: '25°C - 34°C (hot dry conditions favoring thrips)',
      humidity: 'Low to moderate humidity; proliferates during drought stress',
      vectors: 'Onion Thrips (Thrips tabaci) vector in larval stage; survives in infected volunteer onions and winter weeds.'
    },
    organicTreatments: [
      {
        title: 'Spinosad 0.5% SC Bio-Insecticide',
        dosage: '1.25 ml / liter of water',
        notes: 'OMRI-listed naturally derived soil actinomycete fermentation product to aggressively manage thrips vector.'
      },
      {
        title: 'Kaolin Clay Particle Film (Surround WP)',
        dosage: '30 - 50 g / liter of water',
        notes: 'Creates a white mineral barrier over foliage that deters thrips feeding and prevents virus transmission.'
      },
      {
        title: 'Beauveria bassiana Entomopathogenic Fungi',
        dosage: '5 g / liter of water',
        notes: 'Beneficial fungal biocontrol that infects and suppresses thrips nymphs and adults.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Spinetoram 11.7% SC (Delegate)',
        dosage: '0.8 ml / liter of water (160 ml / acre)',
        stage: 'Vector control - early nymph stage',
        interval: 'Spray at 10-day intervals targeting leaf axils where thrips shelter.'
      },
      {
        name: 'Cyantraniliprole 10.26% OD',
        dosage: '1.2 ml / liter of water',
        stage: 'Systemic anthranilic diamide',
        interval: 'Cross-spectrum vector suppression with high rainfastness.'
      }
    ],
    prevention: [
      'Deploy blue or yellow sticky traps (15 traps / acre) to monitor thrips population spikes.',
      'Eradicate all volunteer onions and brassica weeds within 100 meters of fields before planting.',
      'Maintain regular drip irrigation to eliminate drought stress which accelerates thrips feeding injury.'
    ]
  },
  {
    id: 'caterpillar_pest',
    name: 'Caterpillar / Pest Damage',
    scientificName: 'Spodoptera exigua / Helicoverpa armigera',
    category: 'Lepidopteran Foliar Pest',
    defaultConfidence: 96.5,
    severity: 'High',
    severityColor: 'text-red-400 bg-red-500/10 border-red-500/30',
    accentColor: '#ef4444',
    icon: 'Bug',
    summary: 'Nocturnal beet armyworm and cutworm larvae feeding on tubular onion foliage, chewing irregular windows and tunneling inside leaf blades.',
    symptoms: [
      'Windowing and translucent parchment-like patches on foliage where larvae scrape chlorophyll.',
      'Boreholes and entrance holes at the base of leaves with black frass (excrement) accumulation.',
      'Severe foliar shredding leading to canopy collapse and stunted bulb development.',
      'Hollow leaves containing young larvae feeding internally protected from standard contact sprays.'
    ],
    spreadConditions: {
      temperature: '25°C - 35°C (warm dry weather accelerates moth reproductive cycles)',
      humidity: '40% - 70% relative humidity',
      vectors: 'Migratory nocturnal adult moths lay egg clusters on foliage margins.'
    },
    organicTreatments: [
      {
        title: 'Bacillus thuringiensis (Bt) kurstaki',
        dosage: '2 g / liter of water',
        notes: 'Apply in late afternoon when young larvae begin active nocturnal surface feeding.'
      },
      {
        title: 'Neem Oil (10,000 ppm Azadirachtin)',
        dosage: '3 - 5 ml / liter of water with bio-soap emulsifier',
        notes: 'Acts as potent anti-feedant, disrupting larval molting and adult oviposition.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Emamectin Benzoate 5% SG',
        dosage: '0.5 g / liter of water (80 - 100 g / acre)',
        stage: 'Active larval feeding stage',
        interval: 'Translaminar insecticide penetrating leaf cuticle to kill larvae inside hollow leaves.'
      },
      {
        name: 'Chlorantraniliprole 18.5% SC (Coragen)',
        dosage: '0.4 ml / liter of water (60 ml / acre)',
        stage: 'Early instar suppression',
        interval: 'Long-lasting systemic ovi-larvicidal protection up to 14 - 21 days.'
      }
    ],
    prevention: [
      'Install sex pheromone traps (5 traps / acre) to monitor and intercept male moth populations.',
      'Deep summer plowing to expose pupae to predatory birds and desiccating sunlight.',
      'Avoid high-intensity field perimeter lighting that attracts migrating adult moths.'
    ]
  },
  {
    id: 'fusarium_rot',
    name: 'Fusarium Basal Rot',
    scientificName: 'Fusarium oxysporum f. sp. cepae',
    category: 'Soilborne Fungal Rot',
    defaultConfidence: 95.8,
    severity: 'Severe',
    severityColor: 'text-red-500 bg-red-500/15 border-red-500/40',
    accentColor: '#dc2626',
    icon: 'AlertOctagon',
    summary: 'Devastating soil pathogen that enters through roots or basal plate, causing progressive yellowing, leaf tip dieback, and rot of the bulb.',
    symptoms: [
      'Progressive chlorosis and yellowing beginning at leaf tips and drying downward.',
      'Roots turn dark brown, rot, and easily detach when gently pulled from soil.',
      'White to pinkish fungal mycelium growth visible on the basal plate under moist conditions.',
      'Soft, watery brown rot of bulb scales beginning from stem plate upwards.'
    ],
    spreadConditions: {
      temperature: '25°C - 32°C (optimal 28°C soil temperature)',
      humidity: 'Saturated, poorly drained or waterlogged soil sectors',
      vectors: 'Soilborne chlamydospores survive 5+ years; spread via irrigation runoff and infected transplants.'
    },
    organicTreatments: [
      {
        title: 'Trichoderma asperellum / viride Bio-fungicide',
        dosage: '5 g / liter drench or 2.5 kg / acre with farmyard manure',
        notes: 'Actively outcompetes and parasitizes Fusarium hyphae around the root rhizosphere.'
      },
      {
        title: 'Pseudomonas fluorescens Seedling Dip',
        dosage: '10 g / liter slurry dip for 20 minutes before transplanting',
        notes: 'Colonizes root surfaces and induces systemic acquired resistance against vascular wilt.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Carbendazim 50% WP',
        dosage: '2 g / liter of water for seedling root dip',
        stage: 'Preventative pre-transplant dip',
        interval: 'Submerge seedling root systems for 15 minutes immediately prior to planting.'
      },
      {
        name: 'Tebuconazole 25.9% EC',
        dosage: '1.25 ml / liter of water as root drench',
        stage: 'Early field infection stage',
        interval: 'Drench soil surrounding affected patches to arrest mycelial expansion.'
      }
    ],
    prevention: [
      'Practice 4-5 year crop rotation away from allium species (garlic, leek, shallot).',
      'Construct elevated raised planting beds to guarantee rapid surface water drainage.',
      'Avoid root and basal plate injury during cultivation and mechanical weeding.'
    ]
  },
  {
    id: 'virosis',
    name: 'Onion Virosis (Yellow Dwarf)',
    scientificName: 'Onion Yellow Dwarf Virus (OYDV)',
    category: 'Potyvirus Plant Pathogen',
    defaultConfidence: 94.2,
    severity: 'Moderate',
    severityColor: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
    accentColor: '#eab308',
    icon: 'Activity',
    summary: 'Aphid-vectored viral disease characterized by bright yellow streaking, crinkling, flaccidity, and downward twisting of leaves.',
    symptoms: [
      'Yellow streaks and chlorotic mottling developing along leaf veins from the base upward.',
      'Leaves become flaccid, lose turgidity, crinkle, and twist flat along the soil surface.',
      'Severe stunting of entire plant and drastically undersized, unmarketable bulbs.',
      'Flower stalks on seed crops are dwarfed and produce distorted, low-viability seed heads.'
    ],
    spreadConditions: {
      temperature: '18°C - 26°C',
      humidity: '50% - 80% relative humidity',
      vectors: 'Non-persistently transmitted within seconds by over 50 species of aphids (Myzus persicae, Aphis fabae).'
    },
    organicTreatments: [
      {
        title: 'Yellow Sticky Traps',
        dosage: '12 - 15 traps per acre placed at crop canopy level',
        notes: 'Mass-intercepts winged migrant aphids, monitoring vector influx.'
      },
      {
        title: 'Horticultural Paraffinic Mineral Oil',
        dosage: '10 ml / liter of water',
        notes: 'Forms microscopic barrier on leaves that strips viral particles from aphid stylets during probing.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Thiamethoxam 25% WG',
        dosage: '0.3 g / liter of water (80 g / acre)',
        stage: 'Vector knockdown stage',
        interval: 'Systemic neonicotinoid providing rapid aphid control across foliage.'
      },
      {
        name: 'Flonicamid 50% WG',
        dosage: '0.4 g / liter of water',
        stage: 'Targeted anti-feedant vector control',
        interval: 'Halts aphid sap-feeding within 30 minutes, stopping virus inoculation.'
      }
    ],
    prevention: [
      'Plant strictly certified virus-free seed cloves and transplants.',
      'Eradicate all volunteer and perennial allium weeds adjacent to fields before planting.',
      'Separate seed onion crops by at least 1 mile from commercial bulb fields.'
    ]
  },
  {
    id: 'bulb_rot',
    name: 'Bulb Rot & Blight',
    scientificName: 'Erwinia carotovora / Pectobacterium complex',
    category: 'Bacterial & Fungal Soft Rot',
    defaultConfidence: 96.2,
    severity: 'Severe',
    severityColor: 'text-rose-500 bg-rose-500/15 border-rose-500/40',
    accentColor: '#f43f5e',
    icon: 'AlertTriangle',
    summary: 'Bacterial and opportunistic fungal soft rot causing maceration of inner fleshy scales into a slimy, foul-smelling liquid mass.',
    symptoms: [
      'Soft, water-soaked appearance at the neck of the onion following heavy rainfall or overhead irrigation.',
      'Internal fleshy bulb scales turn pale brown, soft, and watery while outer scales remain intact.',
      'Characteristic foul, pungent odor emitting from decaying rotting bulb tissue.',
      'Neck tissue collapses when squeezed gently between fingers.'
    ],
    spreadConditions: {
      temperature: '25°C - 35°C (high temperature favors rapid bacterial pectinase enzymes)',
      humidity: 'Prolonged free water on foliage and necks (> 24 hours)',
      vectors: 'Splashing rain, overhead irrigation, onion maggot flies, and harvesting wounds.'
    },
    organicTreatments: [
      {
        title: 'Copper Hydroxide 77% WP (Kocide)',
        dosage: '2 g / liter of water',
        notes: 'Bactericidal protective barrier preventing bacterial colonization of neck wounds.'
      },
      {
        title: 'Bacillus subtilis Bio-protectant',
        dosage: '5 ml / liter of water',
        notes: 'Produces natural lipopeptides that inhibit soft-rot bacterial propagation.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Streptomycin sulphate 9% + Tetracycline 1% (Plantomycin)',
        dosage: '0.5 g / liter of water',
        stage: 'Immediate post-storm or hail wound treatment',
        interval: 'Spray within 12 hours of mechanical foliage injury to stop bacterial ingress.'
      },
      {
        name: 'Copper Oxychloride 50% WP (Blitox)',
        dosage: '2.5 g / liter of water',
        stage: 'Protective foliage spray',
        interval: 'Apply prior to anticipated rainfall during bulb maturation.'
      }
    ],
    prevention: [
      'Allow crop tops to fall and cure naturally before harvest; avoid harvesting during wet weather.',
      'Cut neck tops leaving at least 3-5 cm length to prevent bacterial ingress into bulb scales.',
      'Cure bulbs under warm dry ventilation (30°C) with low relative humidity before long-term storage.'
    ]
  },
  {
    id: 'botrytis_blight',
    name: 'Botrytis Leaf Blight',
    scientificName: 'Botrytis squamosa',
    category: 'Necrotic Foliar Blight',
    defaultConfidence: 95.7,
    severity: 'High',
    severityColor: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
    accentColor: '#f97316',
    icon: 'Flame',
    summary: 'Rapidly spreading cool-season fungal blight producing numerous small, white, oval lesions surrounded by greenish-silver water-soaked halos.',
    symptoms: [
      'Numerous tiny (1 - 5 mm) white, oval, sunken spots with distinct greenish-silver halos.',
      'Leaf tips die back and blight rapidly when lesion density exceeds 20-30 spots per leaf.',
      'Severe foliar blighting causes premature canopy death, drastically reducing bulb size.',
      'Older outer leaves collapse first, creating a carpet of necrotic dried foliage.'
    ],
    spreadConditions: {
      temperature: '15°C - 22°C (cool moist weather)',
      humidity: '> 85% relative humidity with 8+ hours of leaf wetness',
      vectors: 'Wind-dispersed conidiospores from sclerotia in soil and old cull piles.'
    },
    organicTreatments: [
      {
        title: 'Bio-fungicide Serenade ASO (Bacillus amyloliquefaciens)',
        dosage: '5 ml / liter of water',
        notes: 'Competes for leaf surface nutrients and suppresses Botrytis spore germination.'
      },
      {
        title: 'Potassium Bicarbonate (Armicarb)',
        dosage: '3 g / liter of water',
        notes: 'Alkalinizes leaf surface pH, disrupting fungal cell wall permeability.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Iprodione 50% WP (Rovral)',
        dosage: '2 g / liter of water (400 - 500 g / acre)',
        stage: 'Early lesion appearance',
        interval: 'Dicarboximide fungicide specialized for Botrytis foliar blights.'
      },
      {
        name: 'Fluopyram + Trifloxystrobin (Luna Sensation)',
        dosage: '0.8 ml / liter of water',
        stage: 'Preventative and early curative',
        interval: 'Dual-action SDHI and strobilurin systemic foliar protection.'
      }
    ],
    prevention: [
      'Avoid overhead sprinkler irrigation; schedule furrow/drip irrigation for early morning.',
      'Maintain wide plant spacing to accelerate canopy drying after dews and rain.',
      'Destroy onion cull piles which serve as primary spore factories in spring.'
    ]
  },
  {
    id: 'rust',
    name: 'Onion Rust',
    scientificName: 'Puccinia allii',
    category: 'Obligate Fungal Rust',
    defaultConfidence: 96.1,
    severity: 'Moderate',
    severityColor: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
    accentColor: '#d97706',
    icon: 'Radio',
    summary: 'Airborne fungal pathogen producing bright orange-to-yellow pustules (uredinia) that rupture the leaf cuticle, exhausting plant moisture.',
    symptoms: [
      'Small, circular to elongated, powdery bright orange or reddish-yellow pustules on leaf blades.',
      'Pustules rupture the epidermis, releasing clouds of powdery rusty urediniospores when touched.',
      'Heavily infected leaves turn yellow, curl, dry up, and die prematurely.',
      'Late-stage lesions develop dark brown-to-black teliospores as the plant matures.'
    ],
    spreadConditions: {
      temperature: '12°C - 20°C (cool temperatures, slow dew drying)',
      humidity: 'High relative humidity (near 100%) for 4-6 hours',
      vectors: 'Wind-borne urediniospores travel hundreds of kilometers on air currents.'
    },
    organicTreatments: [
      {
        title: 'Sulfur 80% WDG Foliar Spray',
        dosage: '3 g / liter of water (600 g / acre)',
        notes: 'Inorganic multi-site protectant that stops rust spore germination on foliage.'
      },
      {
        title: 'Ampelomyces quisqualis Bio-fungicide',
        dosage: '5 g / liter of water',
        notes: 'Natural hyperparasite that attacks and feeds directly upon rust pustules.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Propiconazole 25% EC (Tilt)',
        dosage: '1 ml / liter of water (200 ml / acre)',
        stage: 'First pustule appearance',
        interval: 'Triazole curative systemic fungicide arresting internal fungal mycelium.'
      },
      {
        name: 'Azoxystrobin 23% SC',
        dosage: '1 ml / liter of water',
        stage: 'Preventative / early curative',
        interval: 'Broad-spectrum strobilurin providing greening effect and rust suppression.'
      }
    ],
    prevention: [
      'Plant rust-tolerant onion cultivars with upright foliage architecture.',
      'Balance soil nitrogen; excess nitrogen produces tender foliage highly vulnerable to rust.',
      'Eradicate wild alliums (wild leek, chives) in field margins which act as year-round reservoirs.'
    ]
  },
  {
    id: 'xanthomonas_blight',
    name: 'Xanthomonas Leaf Blight',
    scientificName: 'Xanthomonas axonopodis pv. allii',
    category: 'Bacterial Foliar Blight',
    defaultConfidence: 95.3,
    severity: 'High',
    severityColor: 'text-red-400 bg-red-500/10 border-red-500/30',
    accentColor: '#f87171',
    icon: 'Zap',
    summary: 'Warm-weather bacterial pathogen causing water-soaked lenticular lesions that coalesce into extensive dark necrotic streaks across leaves.',
    symptoms: [
      'Water-soaked, translucent, lens-shaped spots that rapidly elongate along leaf veins.',
      'Spots turn pale yellow to olive-brown and coalesce into long necrotic foliar stripes.',
      'Copious bacterial ooze / droplets may form on lesion surfaces under humid early mornings.',
      'Rapid tip blight causing leaves to collapse and die while bulbs remain stunted.'
    ],
    spreadConditions: {
      temperature: '28°C - 35°C (high heat enhances bacterial division rate)',
      humidity: 'Frequent rainstorms and prolonged overhead irrigation',
      vectors: 'Wind-driven rain, sprinkler droplets, contaminated farm equipment and workers.'
    },
    organicTreatments: [
      {
        title: 'Copper Octanoate (Copper Soap)',
        dosage: '4 - 6 ml / liter of water',
        notes: 'Bactericidal protective spray applied preventative every 7-10 days.'
      },
      {
        title: 'Soluble Potassium Silicate',
        dosage: '2 ml / liter of water',
        notes: 'Reinforces epidermal silica layer, preventing bacterial stomatal penetration.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Copper Oxychloride 50% WP + Streptomycin (0.5 g/L)',
        dosage: '2.5 g COC + 0.5 g Streptomycin per liter of water',
        stage: 'Preventative and early infection stage',
        interval: 'Synergistic copper-antibiotic formulation suppressing bacterial multiplication.'
      },
      {
        name: 'Kasugamycin 3% SL',
        dosage: '1.5 ml / liter of water',
        stage: 'Active bacterial stripe phase',
        interval: 'Systemic bactericide inhibiting bacterial protein biosynthesis.'
      }
    ],
    prevention: [
      'Avoid overhead sprinkler irrigation (splashing water is the primary transmission mechanism).',
      'Sanitize all field tools, footwear, and tractors with 10% bleach between field sectors.',
      'Strictly avoid entering, weeding, or cultivating onion fields when foliage is wet.'
    ]
  },
  {
    id: 'anthracnose',
    name: 'Anthracnose / Twister Disease',
    scientificName: 'Colletotrichum coccodes / gloeosporioides',
    category: 'Fungal Anthracnose',
    defaultConfidence: 95.9,
    severity: 'High',
    severityColor: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
    accentColor: '#b45309',
    icon: 'RotateCw',
    summary: 'Severe fungal complex causing leaf chlorosis, distinctive twisting / curling of necks and scapes ("twister disease"), and salmon-pink spore clusters.',
    symptoms: [
      'Characteristic abnormal elongation, curling, twisting, and spiral twisting of necks and leaves ("twister symptoms").',
      'Sunken, circular to oval pale yellow spots on leaves that turn brown with concentric rings.',
      'Salmon-pink to orange gelatinous spore masses (acervuli) appear in centers of lesions during rainy weather.',
      'Bulbs fail to mature normally, exhibiting slender elongated necks with poor storage quality.'
    ],
    spreadConditions: {
      temperature: '24°C - 30°C',
      humidity: '> 85% relative humidity with intermittent heavy monsoon rainfall',
      vectors: 'Soilborne microsclerotia, infected seed sets, and rain splash droplets.'
    },
    organicTreatments: [
      {
        title: 'Trichoderma harzianum Seed / Soil Treatment',
        dosage: '10 g / kg seed or 2.5 kg / acre soil incorporation',
        notes: 'Bio-control agent eliminating Colletotrichum microsclerotia in the topsoil.'
      },
      {
        title: 'Pseudomonas fluorescens Foliar Spray',
        dosage: '10 g / liter of water',
        notes: 'Produces anti-fungal phenazines that inhibit spore germination on leaf necks.'
      }
    ],
    chemicalTreatments: [
      {
        name: 'Azoxystrobin 18.2% + Difenoconazole 11.4% SC',
        dosage: '1 ml / liter of water (200 ml / acre)',
        stage: 'First sign of leaf twisting / curling',
        interval: 'Systemic dual-action fungicide providing curative and translaminar suppression.'
      },
      {
        name: 'Carbendazim 12% + Mancozeb 63% WP (Saaf)',
        dosage: '2 g / liter of water (500 g / acre)',
        stage: 'Early foliar spot stage',
        interval: 'Contact and systemic combination preventing spore release.'
      }
    ],
    prevention: [
      'Use certified disease-free transplants, seeds, and onion sets.',
      'Treat sets/seedlings with bio-fungicide slurry before field transplanting.',
      'Avoid excessive nitrogen fertilizers which promote soft elongated neck tissue prone to twisting.'
    ]
  }
];

export const samplePresets = [
  {
    id: 'sample-early-blight',
    title: 'Early Blight Sample',
    diseaseId: 'early_blight',
    image: '/images/hero-onion.jpg',
    source: 'High-Res Field Diagnostic'
  },
  {
    id: 'sample-purple-blotch',
    title: 'Purple Blotch Sample',
    diseaseId: 'purple_blotch',
    image: '/images/samples/sample-purple-blotch.jpg',
    source: 'AgriAI Augmented Dataset'
  },
  {
    id: 'sample-stemphylium',
    title: 'Stemphylium Blight Sample',
    diseaseId: 'stemphylium_blight',
    image: '/images/samples/sample-stemphylium.jpg',
    source: 'AgriAI Augmented Dataset'
  },
  {
    id: 'sample-iris-yellow',
    title: 'Iris Yellow Virus Sample',
    diseaseId: 'iris_yellow_virus',
    image: '/images/samples/sample-iris-yellow.jpg',
    source: 'AgriAI Augmented Dataset'
  },
  {
    id: 'sample-healthy',
    title: 'Healthy Foliage Sample',
    diseaseId: 'healthy',
    image: '/images/samples/sample-healthy.jpg',
    source: 'AgriAI Control Benchmark'
  }
];
