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
    let text = `AlliumAI Shopkeeper Prescription / ${locDisease.name} (${locDisease.scientificName || disease.scientificName})\n`;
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
    <div className="light-glass-card rounded-3xl p-6 sm:p-8 space-y-6">
      
      {/* 1. Regional Language Toggle Bar for Grassroots Onion Belts */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/90 border border-emerald-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Languages className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 flex items-center gap-2 flex-wrap">
              <span>{t('regionalBeltNotice')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono border border-emerald-200">
                {currentLanguageInfo.belt}
              </span>
            </div>
            <div className="text-[11px] text-slate-600">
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
                    ? 'bg-emerald-600 text-white shadow-sm scale-[1.03]'
                    : 'bg-white text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-emerald-200'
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-100 pb-5">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
            <Sprout className="w-4 h-4" /> {t('managementPlan')}
          </span>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            {t('treatmentTitle')} &bull; <span className="text-emerald-700 font-extrabold">{locDisease.name}</span>
          </h3>
          <p className="text-xs font-mono italic text-emerald-700 mt-0.5">
            {locDisease.scientificName || disease.scientificName} &bull; {currentLanguageInfo.nativeName} ({currentLanguageInfo.name})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-50 transition-colors cursor-pointer shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t('copiedRegimen') : t('copyRegimen')}</span>
          </button>
          
          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 border border-emerald-700 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer shadow-sm"
            title="Download Field Report (PDF) with full spray schedule in selected language"
          >
            <FileDown className="w-3.5 h-3.5 text-white stroke-[2.5]" />
            <span>{t('downloadReport')}</span>
          </button>
        </div>
      </div>

      {/* 3. Category Tabs (Localized) */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 max-w-2xl">
        <button
          onClick={() => setActiveTab('fertilizer')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'fertilizer'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t('tabFertilizer')}</span>
        </button>

        <button
          onClick={() => setActiveTab('organic')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'organic'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Sprout className="w-4 h-4" />
          <span>{t('tabOrganic')}</span>
        </button>

        <button
          onClick={() => setActiveTab('chemical')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'chemical'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>{t('tabChemical')}</span>
        </button>

        <button
          onClick={() => setActiveTab('cultural')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'cultural'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
          }`}
        >
          <Tractor className="w-4 h-4" />
          <span>{t('tabCultural')}</span>
        </button>
      </div>

      {/* Tab: Fertilizers & Manures (Simple Shopkeeper List) */}
      {activeTab === 'fertilizer' && shopGuide && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
            <Package className="w-4 h-4 flex-shrink-0 text-emerald-700" />
            <span>
              <strong>{t('presentToDealer')}:</strong> {shopGuide.simpleProblem} — Show these exact fertilizers and manures to the fertilizer shopkeeper.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-emerald-50/55 border border-emerald-200 space-y-3">
              <h4 className="text-sm font-extrabold text-emerald-800 uppercase tracking-wider flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-emerald-700" />
                <span>{t('fertilizersHeader')}</span>
              </h4>
              <div className="space-y-3">
                {shopGuide.fertilizers?.map((fert, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-white border border-emerald-200/80 shadow-xs space-y-1">
                    <div className="text-sm font-bold text-slate-900">{fert.name}</div>
                    <div className="text-xs font-mono font-bold text-emerald-700">{fert.quantity}</div>
                    <div className="text-xs text-slate-600">{fert.purpose}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-50/55 border border-emerald-200 space-y-3">
              <h4 className="text-sm font-extrabold text-green-800 uppercase tracking-wider flex items-center gap-2">
                <Sprout className="w-4 h-4 text-green-700" />
                <span>{t('manuresHeader')}</span>
              </h4>
              <div className="space-y-3">
                {shopGuide.manures?.map((manure, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-white border border-emerald-200/80 shadow-xs space-y-1">
                    <div className="text-sm font-bold text-slate-900">{manure.name}</div>
                    <div className="text-xs font-mono font-bold text-green-700">{manure.quantity}</div>
                    <div className="text-xs text-slate-600">{manure.purpose}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {shopGuide.avoid && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-red-900 uppercase">{t('avoidHeader')}:</strong> {shopGuide.avoid}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Tab 1: Organic & Bio-Control */}
      {activeTab === 'organic' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
            <Info className="w-4 h-4 flex-shrink-0 text-emerald-700" />
            <span>{t('organicNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {locDisease.organicTreatments?.map((item, idx) => (
              <div 
                key={idx} 
                className="p-5 rounded-2xl bg-white/90 border border-emerald-200 hover:border-emerald-400 hover:shadow-md transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3">
                    <Sprout className="w-4 h-4" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.notes}</p>
                </div>
                
                <div className="pt-3 border-t border-emerald-100">
                  <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide">
                    {t('recommendedDosage')}
                  </span>
                  <div className="text-sm font-mono font-bold text-slate-900 bg-emerald-50 px-3 py-1.5 rounded-lg mt-1 border border-emerald-200">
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
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600" />
            <span>{t('chemicalNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {locDisease.chemicalTreatments?.map((chem, idx) => (
              <div 
                key={idx} 
                className="p-5 rounded-2xl bg-white/90 border border-emerald-200 hover:border-emerald-400 hover:shadow-md transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 mb-3">
                    <FlaskConical className="w-4 h-4" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{chem.name}</h4>
                  <div className="inline-block px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800 mt-1">
                    {chem.stage}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-emerald-100">
                  <div>
                    <span className="text-[11px] text-slate-500">{t('targetDosage')}</span>
                    <div className="text-sm font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 mt-0.5">
                      {chem.dosage}
                    </div>
                  </div>
                  <div className="text-xs text-slate-700">
                    <span className="text-slate-500">{t('interval')}</span> {chem.interval}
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
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center gap-3 text-xs text-sky-900">
            <Tractor className="w-4 h-4 flex-shrink-0 text-sky-700" />
            <span>{t('culturalNote')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {locDisease.prevention?.map((practice, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-white/90 border border-emerald-200 flex items-start gap-3.5 shadow-xs">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white flex-shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-slate-900">
                    {t('agronomicProtocol')}{idx + 1}
                  </h5>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{practice}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
