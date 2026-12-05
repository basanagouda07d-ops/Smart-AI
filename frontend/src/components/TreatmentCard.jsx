import React, { useState } from 'react';
import { 
  Sprout, 
  FlaskConical, 
  Tractor, 
  Check, 
  Copy, 
  AlertTriangle,
  Info,
  Calendar,
  Layers,
  FileDown,
  Languages,
  ShieldCheck,
  Package
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { generateFieldReportPdf } from '../utils/generateFieldReportPdf';
import { diseasesData } from '../data/diseasesData';

export default function TreatmentCard({ disease }) {
  const [activeTab, setActiveTab] = useState('organic');
  const [copied, setCopied] = useState(false);

  const { language, setLanguage, languages, t, localizeDisease, currentLanguageInfo } = useLanguage();

  if (!disease) return null;

  // Resolve localized disease data (falling back smoothly to original English)
  const locDisease = localizeDisease(disease) || disease;
  const baseDisease = diseasesData.find(
    (d) => d.id === (disease.id || disease.diseaseId) || d.name?.toLowerCase() === String(disease.name || '').toLowerCase()
  );
  const shopGuide = locDisease.shopkeeperGuide || disease.shopkeeperGuide || baseDisease?.shopkeeperGuide;

  const handleCopy = () => {
    let text = `AgriAI Shopkeeper Prescription / ${locDisease.name} (${locDisease.scientificName || disease.scientificName})\n`;
    if (shopGuide?.simpleProblem) {
      text += `Problem: ${shopGuide.simpleProblem}\n`;
    }
    text += `${t('foliarSeverity')}: ${disease.severity} | ${t('accuracyScore')}: ${disease.confidence || disease.defaultConfidence}%\n`;
    text += `Language: ${currentLanguageInfo.nativeName} (${currentLanguageInfo.belt})\n\n`;

    if (shopGuide?.fertilizers?.length) {
      text += `== ${t('fertilizersHeader').toUpperCase()} ==\n`;
      shopGuide.fertilizers.forEach((f, i) => {
        text += `${i + 1}. ${f.name}: ${f.quantity} (${f.purpose})\n`;
      });
      text += `\n`;
    }

    if (shopGuide?.manures?.length) {
      text += `== ${t('manuresHeader').toUpperCase()} ==\n`;
      shopGuide.manures.forEach((m, i) => {
        text += `${i + 1}. ${m.name}: ${m.quantity} (${m.purpose})\n`;
      });
      text += `\n`;
    }
    
    text += `== ${t('tabOrganic').toUpperCase()} ==\n`;
    locDisease.organicTreatments?.forEach((o, i) => {
      text += `${i + 1}. ${o.title}: ${o.dosage} - ${o.notes}\n`;
    });

    text += `\n== ${t('tabChemical').toUpperCase()} ==\n`;
    locDisease.chemicalTreatments?.forEach((c, i) => {
      text += `${i + 1}. ${c.name} (${c.dosage}) - ${c.interval}\n`;
    });

    if (shopGuide?.avoid) {
      text += `\n== ${t('avoidHeader').toUpperCase()} ==\n${shopGuide.avoid}\n`;
    }

    text += `\n== ${t('tabCultural').toUpperCase()} ==\n`;
    locDisease.prevention?.forEach((p, i) => {
      text += `${i + 1}. ${p}\n`;
    });

    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } else {
        alert('Clipboard copy is unavailable in this browser context. Please use Download Field Report instead.');
      }
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  };

  const handleDownloadPdf = () => {
    generateFieldReportPdf({
      ...locDisease,
      shopkeeperGuide: shopGuide,
      originalName: disease.name,
      scientificName: disease.scientificName,
      confidence: disease.confidence,
      severity: disease.severity,
      language: language
    });
  };

  return (
    <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 border border-emerald-500/25">
      
      {/* 1. Regional Language Toggle Bar for Grassroots Onion Belts */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#04160a] via-[#072412] to-[#04160a] border border-emerald-500/30 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-[0_0_20px_rgba(16,185,129,0.08)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Languages className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
              <span>{t('regionalBeltNotice')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                {currentLanguageInfo.belt}
              </span>
            </div>
            <div className="text-[11px] text-gray-400">
              Grassroots localization for major onion-growing belts (Maharashtra, Karnataka, Gujarat, MP)
            </div>
          </div>
        </div>

        {/* Language Selector Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {languages.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-400 text-black shadow-[0_0_15px_rgba(52,211,153,0.5)] scale-[1.03]'
                    : 'bg-black/50 text-gray-300 hover:text-white hover:bg-emerald-950/80 border border-emerald-500/20'
                }`}
                title={lang.belt}
              >
                <span>{lang.flag}</span>
                <span>{lang.nativeName}</span>
                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Header with Localized Title, Pathogen, and Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-500/15 pb-5">
        <div>
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sprout className="w-4 h-4" /> {t('managementPlan')}
          </span>
          <h3 className="text-2xl font-bold text-white tracking-tight mt-1">
            {t('treatmentTitle')} &bull; <span className="text-emerald-400 font-extrabold">{locDisease.name}</span>
          </h3>
          <p className="text-xs font-mono italic text-emerald-400/80 mt-0.5">
            {locDisease.scientificName || disease.scientificName} &bull; {currentLanguageInfo.nativeName} ({currentLanguageInfo.name})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold hover:bg-emerald-900/60 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t('copiedRegimen') : t('copyRegimen')}</span>
          </button>
          
          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/30 transition-colors cursor-pointer"
            title="Download Field Report (PDF) with full spray schedule in selected language"
          >
            <FileDown className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
            <span>{t('downloadReport')}</span>
          </button>
        </div>
      </div>

      {/* 3. Category Tabs (Localized) */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#06180e] border border-emerald-500/20 max-w-2xl">
        <button
          onClick={() => setActiveTab('fertilizer')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'fertilizer'
              ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t('tabFertilizer')}</span>
        </button>

        <button
          onClick={() => setActiveTab('organic')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'organic'
              ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sprout className="w-4 h-4" />
          <span>{t('tabOrganic')}</span>
        </button>

        <button
          onClick={() => setActiveTab('chemical')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'chemical'
              ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>{t('tabChemical')}</span>
        </button>

        <button
          onClick={() => setActiveTab('cultural')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'cultural'
              ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(34,197,94,0.4)]'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Tractor className="w-4 h-4" />
          <span>{t('tabCultural')}</span>
        </button>
      </div>

      {/* Tab: Fertilizers & Manures (Simple Shopkeeper List) */}
      {activeTab === 'fertilizer' && shopGuide && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-3 text-xs text-emerald-200">
            <Package className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>
              <strong>{t('presentToDealer')}:</strong> {shopGuide.simpleProblem} — Show these exact fertilizers and manures to the fertilizer shopkeeper.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#082012] border border-emerald-500/25 space-y-3">
              <h4 className="text-sm font-extrabold text-emerald-300 uppercase tracking-wider flex items-center gap-2">
                <FlaskConical className="w-4 h-4" />
                <span>{t('fertilizersHeader')}</span>
              </h4>
              <div className="space-y-3">
                {shopGuide.fertilizers?.map((fert, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#04140a] border border-emerald-500/20 space-y-1">
                    <div className="text-sm font-bold text-white">{fert.name}</div>
                    <div className="text-xs font-mono font-bold text-emerald-300">{fert.quantity}</div>
                    <div className="text-xs text-gray-300">{fert.purpose}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#082012] border border-emerald-500/25 space-y-3">
              <h4 className="text-sm font-extrabold text-green-300 uppercase tracking-wider flex items-center gap-2">
                <Sprout className="w-4 h-4" />
                <span>{t('manuresHeader')}</span>
              </h4>
              <div className="space-y-3">
                {shopGuide.manures?.map((manure, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-[#04140a] border border-emerald-500/20 space-y-1">
                    <div className="text-sm font-bold text-white">{manure.name}</div>
                    <div className="text-xs font-mono font-bold text-green-300">{manure.quantity}</div>
                    <div className="text-xs text-gray-300">{manure.purpose}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {shopGuide.avoid && (
            <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 flex items-start gap-2.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-red-300 uppercase">{t('avoidHeader')}:</strong> {shopGuide.avoid}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Tab 1: Organic & Bio-Control */}
      {activeTab === 'organic' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 text-xs text-emerald-300">
            <Info className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>{t('organicNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {locDisease.organicTreatments?.map((item, idx) => (
              <div 
                key={idx} 
                className="p-5 rounded-2xl bg-[#082012] border border-emerald-500/20 hover:border-emerald-400/40 transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
                    <Sprout className="w-4 h-4" />
                  </div>
                  <h4 className="text-base font-bold text-white">{item.title}</h4>
                  <p className="text-xs text-gray-300 mt-2 leading-relaxed">{item.notes}</p>
                </div>
                
                <div className="pt-3 border-t border-emerald-500/15">
                  <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wide">
                    {t('recommendedDosage')}
                  </span>
                  <div className="text-sm font-mono font-bold text-white bg-black/40 px-3 py-1.5 rounded-lg mt-1 border border-emerald-500/20">
                    {item.dosage}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Tab 2: Chemical Solutions */}
      {activeTab === 'chemical' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-3 text-xs text-amber-300">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400" />
            <span>{t('chemicalNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {locDisease.chemicalTreatments?.map((chem, idx) => (
              <div 
                key={idx} 
                className="p-5 rounded-2xl bg-[#082012] border border-emerald-500/20 hover:border-emerald-400/40 transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
                    <FlaskConical className="w-4 h-4" />
                  </div>
                  <h4 className="text-base font-bold text-white">{chem.name}</h4>
                  <div className="inline-block px-2.5 py-1 rounded-md bg-white/5 text-[11px] font-medium text-gray-300 mt-1">
                    {chem.stage}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-emerald-500/15">
                  <div>
                    <span className="text-[11px] text-gray-400">{t('targetDosage')}</span>
                    <div className="text-sm font-mono font-bold text-emerald-300 bg-black/40 px-2.5 py-1 rounded-md border border-emerald-500/20 mt-0.5">
                      {chem.dosage}
                    </div>
                  </div>
                  <div className="text-xs text-gray-300">
                    <span className="text-gray-400">{t('interval')}</span> {chem.interval}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Tab 3: Cultural & Agronomic */}
      {activeTab === 'cultural' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-3 text-xs text-blue-300">
            <Tractor className="w-4 h-4 flex-shrink-0 text-blue-400" />
            <span>{t('culturalNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {locDisease.prevention?.map((practice, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-[#082012] border border-emerald-500/20 flex items-start gap-3.5">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-white">
                    {t('agronomicProtocol')}{idx + 1}
                  </h5>
                  <p className="text-xs text-gray-300 mt-1 leading-relaxed">{practice}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
