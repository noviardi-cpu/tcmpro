import React, { useState } from 'react';
import { Activity, Plus, Search, Trash2, ShieldAlert, Sparkles, AlertCircle, Leaf, Printer } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { jsPDF } from 'jspdf';
import { getActiveApiKey } from '../services/apiKeyManager';

interface FormulaItem {
  id: string;
  name: string;
  dosage: number;
}

interface Props {
  patientContext?: any;
}

export const HerbalFormulaBuilder: React.FC<Props> = ({ patientContext }) => {
  const [items, setItems] = useState<FormulaItem[]>([]);
  const [herbName, setHerbName] = useState('');
  const [dosage, setDosage] = useState<number | ''>('');
  const [dosesPerDay, setDosesPerDay] = useState<number>(1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [error, setError] = useState('');

  const addItem = () => {
    if (!herbName.trim() || !dosage) return;
    setItems([...items, { id: Date.now().toString(), name: herbName, dosage: Number(dosage) }]);
    setHerbName('');
    setDosage('');
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const totalDosage = items.reduce((acc, curr) => acc + curr.dosage, 0);
  const totalDailyDosage = totalDosage * dosesPerDay;

  const analyzeFormula = async () => {
    if (items.length === 0) return;
    setIsAnalyzing(true);
    setError('');
    
    try {
      const patientInfo = patientContext ? `
Patient Context:
- Age: ${patientContext.age}
- Sex: ${patientContext.sex}
- Complaint: ${patientContext.complaint}
- Symptoms: ${patientContext.selectedSymptoms?.join(', ')}
- Medical History: ${patientContext.medicalHistory}
` : 'No patient context provided.';

      const ai = new GoogleGenAI({ apiKey: getActiveApiKey() });
      const prompt = `You are a TCM Master Herbalist. Analyze this custom herbal formula:
${items.map(i => `- ${i.name}: ${i.dosage}g per dose`).join('\n')}
Doses per day: ${dosesPerDay}
Total Daily Dosage: ${totalDailyDosage}g

${patientInfo}

Please provide a JSON response with this structure:
{
  "actions": "Overall actions of the formula (e.g. Tonify Qi, Clear Heat).",
  "indications": "Conditions this formula treats.",
  "contraindications": "List of any herb-herb interactions, contraindications, herb-drug interactions, or warnings. Pay special attention to the Patient Context and flag if any herb is contraindicated for their symptoms or medical history.",
  "safetyWarning": "High/Medium/Low - Based on dosage, toxicity, and patient context.",
  "synergy": "How these herbs work together."
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
          thinkingConfig: { thinkingBudget: 0 }
        }
      });
      
      const result = JSON.parse(response.text.trim());
      setAnalysis(result);
    } catch (err: any) {
      console.error(err);
      setError('Failed to analyze formula. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const printPrescription = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('TCM PRO - Herbal Prescription', 20, 20);
    
    // Patient Info
    doc.setFontSize(12);
    if (patientContext) {
      doc.text(`Patient: ${patientContext.patientName || '-'}`, 20, 35);
      doc.text(`Age/Sex: ${patientContext.age || '-'} / ${patientContext.sex || '-'}`, 20, 42);
      doc.text(`Complaint: ${patientContext.complaint || '-'}`, 20, 49);
    } else {
      doc.text('Patient: General / No Context', 20, 35);
    }

    doc.setFontSize(16);
    doc.text('Formula Items', 20, 65);

    doc.setFontSize(12);
    let y = 75;
    items.forEach((item, index) => {
      doc.text(`${index + 1}. ${item.name}`, 20, y);
      doc.text(`${item.dosage}g`, 150, y);
      y += 8;
    });

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text(`Single Dose: ${totalDosage}g`, 20, y);
    doc.text(`Doses per day: ${dosesPerDay}`, 80, y);
    doc.text(`Total Daily: ${totalDailyDosage}g`, 140, y);
    doc.setFont('helvetica', 'normal');

    if (analysis) {
      y += 15;
      doc.setFontSize(14);
      doc.text('AI Safety Analysis & Efficacy', 20, y);
      y += 10;
      doc.setFontSize(10);
      
      const splitContra = doc.splitTextToSize(`Safety: ${analysis.safetyWarning}\nContraindications: ${analysis.contraindications}`, 170);
      doc.text(splitContra, 20, y);
      y += splitContra.length * 6 + 5;
      
      const splitActions = doc.splitTextToSize(`Actions: ${analysis.actions}`, 170);
      doc.text(splitActions, 20, y);
    }

    doc.save(`Prescription_${patientContext?.patientName?.replace(/\s+/g, '_') || 'TCM'}.pdf`);
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto h-full overflow-y-auto scrollbar-hide space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <Leaf className="w-8 h-8 text-emerald-400" />
        <h1 className="text-3xl font-black text-slate-100 tracking-tighter">Herbal Formula Builder</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Builder Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col gap-4">
          <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-400" /> Add Herb
          </h2>
          
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input 
                type="text" 
                placeholder="Herb name (Pinyin or English)" 
                className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-sm focus:border-emerald-500 outline-none"
                value={herbName}
                onChange={e => setHerbName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addItem()}
              />
            </div>
            <div className="w-24 relative">
              <input 
                type="number" 
                placeholder="Grams" 
                className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 text-sm focus:border-emerald-500 outline-none"
                value={dosage}
                onChange={e => setDosage(e.target.value ? Number(e.target.value) : '')}
                onKeyDown={e => e.key === 'Enter' && addItem()}
              />
            </div>
            <button 
              onClick={addItem}
              disabled={!herbName.trim() || !dosage}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 rounded-xl font-bold flex items-center justify-center transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex gap-3 items-center mt-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800">
            <span className="text-sm font-bold text-slate-300">Doses per day:</span>
            <input 
              type="number" 
              className="bg-slate-900 border border-slate-700 rounded-lg py-1.5 px-3 text-sm focus:border-emerald-500 outline-none w-24 text-center font-bold text-slate-100"
              value={dosesPerDay}
              onChange={e => setDosesPerDay(Number(e.target.value) || 1)}
              min="1"
            />
          </div>

          <div className="flex-1 mt-2 border border-slate-800 rounded-xl overflow-hidden flex flex-col bg-slate-950/50">
            <div className="bg-slate-800 p-3 grid grid-cols-12 gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-8">Herb</div>
              <div className="col-span-3 text-right">Dosage</div>
              <div className="col-span-1"></div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2 max-h-60">
              {items.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  No herbs added yet.
                </div>
              ) : (
                items.map(item => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center p-3 bg-slate-900 border border-slate-800 rounded-lg">
                    <div className="col-span-8 font-medium text-slate-200">{item.name}</div>
                    <div className="col-span-3 text-right text-emerald-400 font-mono">{item.dosage}g</div>
                    <div className="col-span-1 flex justify-end">
                      <button onClick={() => removeItem(item.id)} className="text-rose-500 hover:text-rose-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="bg-slate-800 p-4 flex justify-between items-center border-t border-slate-700 flex-wrap gap-2">
              <div className="text-xs text-slate-400">Single Dose: <span className="font-mono text-slate-200">{totalDosage}g</span></div>
              <div className="flex items-center gap-2">
                <span className="text-slate-300 font-bold uppercase tracking-widest text-xs">Total Daily:</span>
                <span className="text-emerald-400 font-black text-xl font-mono">{totalDailyDosage}g</span>
              </div>
            </div>
          </div>
          
          <button 
            onClick={analyzeFormula}
            disabled={items.length === 0 || isAnalyzing}
            className="mt-2 w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-indigo-900/50"
          >
            {isAnalyzing ? (
              <Activity className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            {isAnalyzing ? 'Analyzing...' : 'Analyze Formula with AI'}
          </button>
        </div>

        {/* Analysis Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" /> AI Safety & Efficacy Analysis
            </h2>
            <button 
              onClick={printPrescription}
              disabled={items.length === 0}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors border border-slate-700"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
          
          {error && (
            <div className="p-4 bg-rose-500/20 border border-rose-500/50 rounded-xl text-rose-400 flex items-start gap-3 mb-4">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!analysis && !error ? (
            <div className="h-48 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl">
              <ShieldAlert className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm">Add herbs and analyze to see safety and indications.</p>
            </div>
          ) : analysis ? (
            <div className="space-y-6">
              <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                analysis.safetyWarning?.toLowerCase().includes('high') 
                  ? 'bg-rose-500/10 border-rose-500/50 text-rose-300'
                  : analysis.safetyWarning?.toLowerCase().includes('medium')
                    ? 'bg-amber-500/10 border-amber-500/50 text-amber-300'
                    : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300'
              }`}>
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold uppercase tracking-widest text-xs mb-1">Safety Level: {analysis.safetyWarning}</h3>
                  <p className="text-sm opacity-90">{analysis.contraindications}</p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Actions</h3>
                <p className="text-slate-200 text-sm leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">{analysis.actions}</p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Indications</h3>
                <p className="text-slate-200 text-sm leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">{analysis.indications}</p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Formula Synergy</h3>
                <p className="text-slate-200 text-sm leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">{analysis.synergy}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default HerbalFormulaBuilder;
